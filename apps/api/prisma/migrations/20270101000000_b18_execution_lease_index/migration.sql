-- B18 (additive only): index for the expired-lease reclaim scan in
-- modules/practice/service.ts claimNextJob (RUNNING + leaseExpiresAt < now).
CREATE INDEX "ExecutionJob_status_leaseExpiresAt_idx" ON "ExecutionJob"("status", "leaseExpiresAt");
