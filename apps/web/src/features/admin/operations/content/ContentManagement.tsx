"use client";
import { useMemo, useState } from "react";
import { Card, Input, SampleNote, Select } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { ContentOverview } from "./ContentOverview";
import { ContentTable } from "./ContentTable";

/** State P30-G: Learning & Content oversight. */
export function ContentManagement() {
  const content = useOperationsStore((s) => s.content);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const filtered = useMemo(() => content.filter((c) =>
    (status === "All" || c.status === status) &&
    `${c.title} ${c.author} ${c.id}`.toLowerCase().includes(query.toLowerCase()),
  ), [content, query, status]);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Learning & Content</h2>
        <p className="mt-1 text-sm text-muted">Oversight of paths, courses, lessons and resources. Authoring lives in P28/P29.</p>
      </div>
      <SampleNote />
      <ContentOverview />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <Input aria-label="Search content" placeholder="Search content…" value={query}
            onChange={(e) => setQuery(e.target.value)} className="w-auto min-w-[220px]" />
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
            {["All", "Published", "In Review", "Draft", "Changes Requested", "Hidden"].map((s) => <option key={s}>{s}</option>)}
          </Select>
        </div>
        <ContentTable items={filtered} />
      </Card>
    </div>
  );
}
