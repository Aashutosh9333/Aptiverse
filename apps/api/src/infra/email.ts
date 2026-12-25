import { emailConfigured, env, isProduction } from "../config/env.js";
import { logger } from "../shared/logger.js";

// B18 phase 11 — transactional email adapter (Resend).
//
// Honest delivery semantics: "accepted" means the provider API returned
// 2xx — it is NOT proof of inbox delivery. Bounces/complaints/delivery
// events require provider webhooks (not configured) and a verified
// sending domain with SPF/DKIM/DMARC (operator DNS task, phase-11 doc).
// Until then, code and UI must say "sent/accepted", never "delivered".
//
// Without a provider: development logs the message ([dev], local only,
// may contain OTP/reset links — never enable in shared environments);
// production fails closed and never logs codes/links/tokens.

export type EmailResult =
  | { status: "accepted"; provider: "resend" }
  | { status: "dev-logged"; provider: "none" }
  | { status: "not-configured"; provider: "none" }
  | { status: "failed"; provider: "resend"; httpStatus?: number };

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  /** Provider idempotency key — safe retries without double-send. */
  idempotencyKey?: string;
}

export async function sendEmailAdapter(
  message: EmailMessage,
): Promise<EmailResult> {
  if (!emailConfigured) {
    if (!isProduction) {
      logger.info(
        `[dev] email to ${message.to}: ${message.subject}\n${message.text}`,
      );
      return { status: "dev-logged", provider: "none" };
    }
    logger.warn(
      "email requested but RESEND_API_KEY/EMAIL_FROM are not configured",
    );
    return { status: "not-configured", provider: "none" };
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        ...(message.idempotencyKey
          ? { "Idempotency-Key": message.idempotencyKey }
          : {}),
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      // Status only — provider bodies can echo addresses/content.
      logger.error("email provider rejected message", {
        status: response.status,
      });
      return { status: "failed", provider: "resend", httpStatus: response.status };
    }
    return { status: "accepted", provider: "resend" };
  } catch (err) {
    logger.error("email provider request failed", { err });
    return { status: "failed", provider: "resend" };
  }
}

export function emailModeLabel(): string {
  return emailConfigured
    ? "resend configured (accepted != delivered; domain verification is an operator task)"
    : isProduction
      ? "not configured (email fails closed in production)"
      : "not configured (dev logging only)";
}
