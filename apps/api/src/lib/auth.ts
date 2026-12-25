import {
  authConfigured,
  emailConfigured,
  env,
  githubConfigured,
  googleConfigured,
  isProduction,
} from "../config/env.js";
import { getDbClient } from "./db.js";

// Better Auth 1.7.31 (exact pin). Guest-first: anonymous session on first
// save, Google primary, GitHub read:user, email OTP fallback, plus
// email/password. Lazily constructed so the API boots before DB setup;
// auth routes return 503 until DATABASE_URL + BETTER_AUTH_SECRET exist.
// Option names verified against the installed 1.7.31 type definitions
// (@better-auth/core init-options): advanced.useSecureCookies,
// advanced.defaultCookieAttributes, session.expiresIn/updateAge,
// emailOTP expiresIn/allowedAttempts.

export { authConfigured };

// Transactional email via Resend when configured. Without a provider,
// development logs the message (labelled [dev], local only) so flows can be
// exercised; production NEVER logs codes/links/tokens and fails closed with
// a generic error. Provider configuration: docs/backend/B08/provider-configuration.md.
async function sendEmail(
  to: string,
  subject: string,
  text: string,
): Promise<void> {
  // B18: delivery goes through infra/email.ts (timeout, idempotency,
  // accepted != delivered). Semantics preserved: dev logs, production
  // without a provider fails closed, provider failure throws generic.
  const { sendEmailAdapter } = await import("../infra/email.js");
  const result = await sendEmailAdapter({ to, subject, text });
  if (result.status === "accepted" || result.status === "dev-logged") return;
  if (result.status === "not-configured") {
    throw new Error("Email is not available right now.");
  }
  throw new Error("Could not send email. Try again later.");
}

/**
 * B11: transactional email for support/policy notices. Returns true only
 * when a real provider accepted the message; dev logging is NOT delivery
 * and production without a provider returns false (never faked).
 */
export async function sendTransactionalEmail(
  to: string, subject: string, text: string,
): Promise<boolean> {
  if (!emailConfigured) return false;
  try {
    await sendEmail(to, subject, text);
    return true;
  } catch {
    return false;
  }
}

async function sendOtpEmail(email: string, otp: string): Promise<void> {
  await sendEmail(
    email,
    "Your APTIVERSE sign-in code",
    `Your APTIVERSE sign-in code is ${otp}. It expires in 5 minutes. If you did not request this, ignore this email.`,
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cached: any;

export async function getAuth() {
  if (cached) return cached;
  if (!authConfigured || !env.BETTER_AUTH_SECRET) {
    throw new Error("Auth is not configured.");
  }
  const [{ betterAuth }, { prismaAdapter }, { anonymous }, { emailOTP }, { twoFactor }] =
    await Promise.all([
      import("better-auth"),
      import("better-auth/adapters/prisma"),
      import("better-auth/plugins/anonymous"),
      import("better-auth/plugins/email-otp"),
      import("better-auth/plugins/two-factor"),
    ]);
  cached = betterAuth({
    // Shared Prisma singleton — no second client (see lib/db.ts).
    database: prismaAdapter(getDbClient(), { provider: "postgresql" }),
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    appName: "APTIVERSE",
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // B08: official Better Auth reset flow (single-use, 1h, sessions
      // revoked on reset). Hashing is Better Auth scrypt; never our own.
      resetPasswordTokenExpiresIn: 3600,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, url }) {
        await sendEmail(
          user.email,
          "Reset your APTIVERSE password",
          `Reset your password: ${url}\nThis link expires in 1 hour and can be used once. If you did not request this, ignore this email.`,
        );
      },
      async onPasswordReset({ user }) {
        const { recordSecurityEvent } = await import(
          "../modules/settings/core.js"
        );
        await recordSecurityEvent(user.id, "password_changed", {
          metadata: { via: "reset" },
        }).catch(() => {});
      },
    },
    emailVerification: {
      expiresIn: 3600,
      sendOnSignUp: false,
      autoSignInAfterVerification: true,
      async sendVerificationEmail({ user, url }) {
        await sendEmail(
          user.email,
          "Verify your APTIVERSE email",
          `Verify your email: ${url}\nThis link expires in 1 hour. If you did not request this, ignore this email.`,
        );
      },
      async afterEmailVerification(user) {
        const { recordSecurityEvent } = await import(
          "../modules/settings/core.js"
        );
        await recordSecurityEvent(user.id, "email_verified").catch(() => {});
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "learner",
          input: false,
        },
      },
      changeEmail: {
        enabled: true,
        // Verified accounts must confirm from the OLD address first; the
        // new address then verifies before it becomes active.
        updateEmailWithoutVerification: false,
        async sendChangeEmailConfirmation({ user, newEmail, url }) {
          await sendEmail(
            user.email,
            "Confirm your APTIVERSE email change",
            `A change of your APTIVERSE email to ${newEmail} was requested. Confirm: ${url}\nIf you did not request this, ignore this email and consider changing your password.`,
          );
        },
      },
      // Account deletion is the B08 lifecycle state machine (grace period,
      // per-entity retention) — never Better Auth's immediate delete.
      deleteUser: { enabled: false },
    },
    account: {
      accountLinking: {
        enabled: true,
        // No implicit linking on OAuth sign-in (takeover guard): linking
        // happens only explicitly from Settings while authenticated.
        disableImplicitLinking: true,
        allowDifferentEmails: false,
        allowUnlinkingAll: false,
        trustedProviders: [],
      },
    },
    // WEB_ORIGIN + TRUSTED_ORIGINS; localhost dev origins only outside prod.
    trustedOrigins: env.trustedOrigins,
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // refresh at most daily
      // Sensitive operations (unlink, delete-class actions) need a session
      // authenticated within 15 minutes (Better Auth freshSessionMiddleware).
      freshAge: 15 * 60,
    },
    databaseHooks: {
      session: {
        create: {
          after: async (session: { userId: string; ipAddress?: string | null; userAgent?: string | null }) => {
            // Security activity: real sign-ins only (skip anonymous guests).
            try {
              const user = await getDbClient().user.findUnique({
                where: { id: session.userId },
                select: { isAnonymous: true },
              });
              if (user && !user.isAnonymous) {
                const { recordSecurityEvent } = await import(
                  "../modules/settings/core.js"
                );
                await recordSecurityEvent(session.userId, "login", {
                  ip: session.ipAddress ?? undefined,
                  userAgent: session.userAgent ?? undefined,
                });
              }
            } catch {
              // Audit failure never blocks sign-in.
            }
          },
        },
      },
      account: {
        create: {
          after: async (account: { userId: string; providerId: string }) => {
            if (account.providerId === "credential") return;
            const { recordSecurityEvent } = await import(
              "../modules/settings/core.js"
            );
            await recordSecurityEvent(account.userId, "oauth_connected", {
              metadata: { provider: account.providerId },
            }).catch(() => {});
          },
        },
      },
    },
    advanced: {
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
        path: "/",
      },
    },
    socialProviders: {
      ...(googleConfigured
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID as string,
              clientSecret: env.GOOGLE_CLIENT_SECRET as string,
            },
          }
        : {}),
      ...(githubConfigured
        ? {
            github: {
              clientId: env.GITHUB_CLIENT_ID as string,
              clientSecret: env.GITHUB_CLIENT_SECRET as string,
              scope: ["read:user"],
            },
          }
        : {}),
    },
    plugins: [
      anonymous({ onLinkAccount: async () => {} }),
      emailOTP({
        expiresIn: 300,
        allowedAttempts: 3,
        async sendVerificationOTP({
          email,
          otp,
        }: {
          email: string;
          otp: string;
        }) {
          await sendOtpEmail(email, otp);
        },
      }),
      // B08: official TOTP + backup codes. Verification is required before
      // activation (skipVerificationOnEnable stays false); account lockout
      // after 10 failed second-factor attempts for 15 minutes.
      twoFactor({
        issuer: "APTIVERSE",
        skipVerificationOnEnable: false,
        allowPasswordless: false,
        twoFactorCookieMaxAge: 600,
        accountLockout: {
          enabled: true,
          maxFailedAttempts: 10,
          durationSeconds: 900,
        },
      }),
    ],
  });
  return cached;
}
