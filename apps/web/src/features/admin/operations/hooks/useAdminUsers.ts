"use client";
import { useMemo, useState } from "react";
import { useOperationsStore } from "../store/operations-ui.store";

export function useAdminUsers() {
  const users = useOperationsStore((s) => s.users);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [role, setRole] = useState("All");
  const filtered = useMemo(() => users.filter((u) =>
    (status === "All" || u.status === status) &&
    (role === "All" || u.role.includes(role)) &&
    (`${u.name} ${u.email} ${u.id}`.toLowerCase().includes(query.toLowerCase())),
  ), [users, query, status, role]);
  return { users: filtered, total: users.length, query, setQuery, status, setStatus, role, setRole };
}
