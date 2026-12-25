// B10 admin provisioning CLI — the ONLY way to create the first super
// admin. No public admin signup, no hardcoded/default credentials: the
// target user must already exist (registered normally), and the operator
// supplies identity via environment on a trusted host.
//
// Usage:
//   ADMIN_PROVISION_EMAIL=you@example.com ADMIN_PROVISION_ROLE=SUPER_ADMIN \
//   ADMIN_PROVISION_REASON="Founder bootstrap" pnpm --filter @aptiverse/api provision-admin
//
// Idempotent: re-running with the same email+role is a no-op (audited).
// Production: run once from the deployment host with DATABASE_URL set,
// then remove the env vars. The new admin must enrol TOTP before any
// high-risk action (MFA gate).
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main(): Promise<void> {
  const email = process.env.ADMIN_PROVISION_EMAIL?.trim().toLowerCase();
  const roleKey = (process.env.ADMIN_PROVISION_ROLE ?? "SUPER_ADMIN").trim();
  const reason = process.env.ADMIN_PROVISION_REASON?.trim();
  if (!email || !reason) {
    console.error(
      "ADMIN_PROVISION_EMAIL and ADMIN_PROVISION_REASON are required. " +
        "Refusing to provision without an explicit operator identity and reason.",
    );
    process.exit(2);
  }
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required.");
    process.exit(2);
  }
  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, isAnonymous: true, emailVerified: true },
  });
  if (!user) {
    console.error(
      `No user with email ${email}. Register normally first; there is no admin signup.`,
    );
    process.exit(1);
  }
  if (user.isAnonymous) {
    console.error("Guest accounts cannot hold platform roles.");
    process.exit(1);
  }
  const role = await db.platformRole.findUnique({ where: { key: roleKey } });
  if (!role) {
    console.error(
      `Role ${roleKey} not found. Run the seed first (pnpm db:seed) to create system roles.`,
    );
    process.exit(1);
  }
  const existing = await db.platformRoleAssignment.findFirst({
    where: { userId: user.id, roleId: role.id, revokedAt: null },
  });
  if (existing) {
    console.log(`Already provisioned: ${email} holds ${roleKey} (assignment ${existing.id}). No change.`);
    return;
  }
  const { audit } = await import("../src/modules/audit/core.js");
  const assignment = await db.$transaction(async (tx) => {
    const created = await tx.platformRoleAssignment.create({
      data: { userId: user.id, roleId: role.id, reason },
    });
    await audit(tx as never, {
      actorId: null, actorRole: "provisioning-cli",
      action: "admin.roles.assigned", targetType: "user", targetId: user.id,
      reason, after: { role: roleKey, via: "provisioning-cli" },
    });
    return created;
  });
  console.log(
    `Provisioned ${email} as ${roleKey} (assignment ${assignment.id}). ` +
      "Next: sign in, enrol TOTP in Settings → Security (required for high-risk actions), " +
      "and remove ADMIN_PROVISION_* from the environment.",
  );
}

main()
  .catch((err) => {
    console.error("Provisioning failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
