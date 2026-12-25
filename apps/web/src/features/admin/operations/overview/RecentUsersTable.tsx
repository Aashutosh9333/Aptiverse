"use client";
import { MoreHorizontal } from "lucide-react";
import { Badge, Card, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function RecentUsersTable() {
  const users = useOperationsStore((s) => s.users);
  const setView = useOperationsStore((s) => s.setView);
  return (
    <Card title="Recent User Registrations"
      action={<button onClick={() => setView("users")} className="text-sm font-semibold text-primary-strong hover:underline">View All Users →</button>}>
      <DataTable head={["User", "Role", "Registered", "Account Status", "Actions"]}>
        {users.slice(0, 5).map((u) => (
          <Row key={u.id} onClick={() => setView("users")}>
            <Cell><span className="font-semibold">{u.name}</span><br /><span className="text-xs text-muted">{u.id}</span></Cell>
            <Cell>{u.role}</Cell>
            <Cell>{u.registered}</Cell>
            <Cell><Badge tone={statusTone(u.status)}>{u.status}</Badge></Cell>
            <Cell><MoreHorizontal size={16} className="text-muted" /></Cell>
          </Row>
        ))}
      </DataTable>
    </Card>
  );
}
