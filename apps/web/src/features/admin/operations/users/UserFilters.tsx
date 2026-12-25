"use client";
import { Input, Select } from "../components/ops-ui";

export function UserFilters({ query, setQuery, status, setStatus, role, setRole }: {
  query: string; setQuery: (v: string) => void;
  status: string; setStatus: (v: string) => void;
  role: string; setRole: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Input aria-label="Search users" placeholder="Search name, email or ID…" value={query}
        onChange={(e) => setQuery(e.target.value)} className="w-auto min-w-[220px] flex-1 sm:flex-none" />
      <Select aria-label="Account status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
        {["All", "Active", "Restricted", "Suspended", "Pending verification"].map((s) => <option key={s}>{s}</option>)}
      </Select>
      <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} className="w-auto">
        {["All", "Developer", "Reviewer", "Recruiter"].map((s) => <option key={s}>{s}</option>)}
      </Select>
    </div>
  );
}
