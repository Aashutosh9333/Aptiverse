"use client";
import { useState } from "react";
import { Card, SampleNote } from "../components/ops-ui";
import { useAdminUsers } from "../hooks/useAdminUsers";
import type { AdminUser } from "../types/operations.types";
import { UserDetailsDrawer } from "./UserDetailsDrawer";
import { UserFilters } from "./UserFilters";
import { UserTable } from "./UserTable";

/** States P30-C/D: user management + details drawer. */
export function UserManagement() {
  const { users, total, query, setQuery, status, setStatus, role, setRole } = useAdminUsers();
  const [selected, setSelected] = useState<AdminUser | null>(null);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">User Management</h2>
        <p className="mt-1 text-sm text-muted">{users.length} of {total} loaded users (bounded page; search to narrow).</p>
      </div>
      <SampleNote />
      <Card>
        <div className="mb-4"><UserFilters query={query} setQuery={setQuery} status={status} setStatus={setStatus} role={role} setRole={setRole} /></div>
        <UserTable users={users} onSelect={setSelected} />
      </Card>
      {selected ? <UserDetailsDrawer user={selected} onClose={() => setSelected(null)} /> : null}
    </div>
  );
}
