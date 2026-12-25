"use client";
import { useMemo, useState } from "react";
import { Card, Input, SampleNote, Select } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import type { Organization } from "../types/operations.types";
import { OrganizationDetailsDrawer } from "./OrganizationDetailsDrawer";
import { OrganizationTable } from "./OrganizationTable";

/** States P30-E/F: organization management + details. */
export function OrganizationManagement() {
  const organizations = useOperationsStore((s) => s.organizations);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [selected, setSelected] = useState<Organization | null>(null);
  const filtered = useMemo(() => organizations.filter((o) =>
    (status === "All" || o.status === status) &&
    `${o.name} ${o.id} ${o.owner}`.toLowerCase().includes(query.toLowerCase()),
  ), [organizations, query, status]);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Organization Management</h2>
        <p className="mt-1 text-sm text-muted">Verification protects learners and candidates. Application data stays private.</p>
      </div>
      <SampleNote />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <Input aria-label="Search organizations" placeholder="Search organizations…" value={query}
            onChange={(e) => setQuery(e.target.value)} className="w-auto min-w-[220px]" />
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
            {["All", "Verified", "Pending", "Suspended"].map((s) => <option key={s}>{s}</option>)}
          </Select>
        </div>
        <OrganizationTable organizations={filtered} onSelect={setSelected} />
      </Card>
      {selected ? <OrganizationDetailsDrawer org={selected} onClose={() => setSelected(null)} /> : null}
    </div>
  );
}
