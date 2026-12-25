"use client";
import { Avatar, Badge, Cell, DataTable, EmptyState, Row, statusTone } from "../components/ops-ui";
import type { AdminUser } from "../types/operations.types";

export function UserTable({ users, onSelect }: { users: AdminUser[]; onSelect: (u: AdminUser) => void }) {
  if (users.length === 0) return <EmptyState title="No users match" desc="Try a different search or filter." />;
  return (
    <DataTable head={["User", "Role", "Registered", "Status", "Last active", "Reports"]}>
      {users.map((u) => (
        <Row key={u.id} onClick={() => onSelect(u)}>
          <Cell>
            <span className="flex items-center gap-2.5">
              <Avatar name={u.name} size={32} />
              <span><span className="font-semibold">{u.name}</span><br />
              <span className="text-xs text-muted">{u.id} · {u.email}</span></span>
            </span>
          </Cell>
          <Cell>{u.role}</Cell>
          <Cell>{u.registered}</Cell>
          <Cell><Badge tone={statusTone(u.status)}>{u.status}</Badge></Cell>
          <Cell className="text-muted">{u.lastActive}</Cell>
          <Cell>{u.reports > 0 ? <Badge tone="warning">{u.reports}</Badge> : "0"}</Cell>
        </Row>
      ))}
    </DataTable>
  );
}
