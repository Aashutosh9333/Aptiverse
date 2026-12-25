"use client";
// P30 Help & Support workspace (B11): ticket queue, knowledge base,
// policies, public status and analytics inside the existing console.
// Server permissions scope every query; 403s render denied states.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import {
  Badge, Btn, Card, Cell, DataTable, EmptyState, Input, Row, Select, statusTone,
} from "../components/ops-ui";
import { KnowledgeAdmin } from "./KnowledgeAdmin";
import { PoliciesAdmin } from "./PoliciesAdmin";
import { StatusAnalyticsAdmin } from "./StatusAnalyticsAdmin";
import { SupportTicketDrawer } from "./SupportTicketDrawer";
import { supportAdminApi, type AdminTicket } from "./help-admin.api";

const STATUSES = ["OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_USER", "WAITING_INTERNAL", "RESOLVED", "CLOSED"];
const CATEGORIES = ["account", "security", "learning", "project", "review", "portfolio", "recruitment", "technical", "privacy", "bug", "feature", "other"];
export const label = (s: string) => s.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export function DeniedOrError({ error, retry }: { error: unknown; retry: () => void }) {
  const denied = error instanceof ApiError && error.status === 403;
  return (
    <EmptyState
      title={denied ? "Access denied" : "Could not load"}
      desc={denied
        ? "Your role does not include this permission. Ask a Super Admin to grant it through a custom role."
        : error instanceof ApiError ? error.message : "Something went wrong."}
      action={<Btn variant="primary" onClick={retry}>Retry</Btn>}
    />
  );
}

export function SupportManagement() {
  const [tab, setTab] = useState<"tickets" | "knowledge" | "policies" | "status">("tickets");
  const tabs = [
    { id: "tickets" as const, label: "Ticket Queue" },
    { id: "knowledge" as const, label: "Knowledge Base" },
    { id: "policies" as const, label: "Policies" },
    { id: "status" as const, label: "Status & Analytics" },
  ];
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Help &amp; Support</h2>
        <p className="mt-1 text-sm text-muted">
          Private tickets, published help content, policy versions and public status.
          User-facing help lives in P32.
        </p>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-border" aria-label="Help admin sections">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium ${tab === t.id ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === "tickets" ? <TicketQueue /> : null}
      {tab === "knowledge" ? <KnowledgeAdmin /> : null}
      {tab === "policies" ? <PoliciesAdmin /> : null}
      {tab === "status" ? <StatusAnalyticsAdmin /> : null}
    </div>
  );
}

function TicketQueue() {
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [assignee, setAssignee] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminTicket | null>(null);
  const params = new URLSearchParams({ limit: "25", page: String(page) });
  if (status) params.set("status", status);
  if (category) params.set("category", category);
  if (priority) params.set("priority", priority);
  if (assignee) params.set("assignee", assignee);
  if (q.trim()) params.set("q", q.trim());
  const tickets = useQuery({
    queryKey: ["admin-tickets", params.toString()],
    queryFn: () => supportAdminApi.tickets(params), retry: false,
  });
  const agents = useQuery({ queryKey: ["admin-agents"], queryFn: supportAdminApi.agents, retry: false });
  const reset = () => setPage(1);
  return (
    <div className="space-y-4">
      {tickets.data ? (
        <div className="flex flex-wrap gap-2">
          <Badge tone="pill">Scope: {tickets.data.scope}</Badge>
          {STATUSES.map((s) => (
            <Badge key={s} tone={statusTone(s)}>{label(s)}: {tickets.data!.counts[s] ?? 0}</Badge>
          ))}
        </div>
      ) : null}
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <Select aria-label="Status" value={status} className="w-auto"
            onChange={(e) => { setStatus(e.target.value); reset(); }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </Select>
          <Select aria-label="Category" value={category} className="w-auto"
            onChange={(e) => { setCategory(e.target.value); reset(); }}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </Select>
          <Select aria-label="Priority" value={priority} className="w-auto"
            onChange={(e) => { setPriority(e.target.value); reset(); }}>
            <option value="">All priorities</option>
            {["low", "normal", "high", "critical"].map((p) => <option key={p} value={p}>{label(p)}</option>)}
          </Select>
          <Select aria-label="Assignee" value={assignee} className="w-auto"
            onChange={(e) => { setAssignee(e.target.value); reset(); }}>
            <option value="">Any assignee</option>
            <option value="unassigned">Unassigned</option>
            <option value="me">Assigned to me</option>
            {(agents.data?.items ?? []).map((a) => (
              <option key={a.id} value={a.id}>{a.name} ({a.openTickets} open)</option>
            ))}
          </Select>
          <Input aria-label="Search tickets" placeholder="Search subject or SUP-…"
            value={q} onChange={(e) => { setQ(e.target.value); reset(); }} className="w-56" />
        </div>
        {tickets.isLoading ? <p className="text-sm text-muted">Loading queue…</p>
          : tickets.error ? <DeniedOrError error={tickets.error} retry={() => tickets.refetch()} />
          : tickets.data!.items.length === 0
            ? <EmptyState title="No tickets" desc="No tickets in your scope match these filters." />
            : (
              <DataTable head={["Ticket", "Requester", "Category", "Priority", "Status", "Assignee", "Updated"]}>
                {tickets.data!.items.map((t) => (
                  <Row key={t.id} onClick={() => setSelected(t)}>
                    <Cell>
                      <span className="font-semibold">{t.subject}</span>
                      <br /><span className="text-xs text-muted">
                        {t.publicId} · {t.messageCount} messages · {t.attachmentCount} attachments
                        {t.escalationTeam ? ` · escalated: ${label(t.escalationTeam)}` : ""}
                      </span>
                    </Cell>
                    <Cell>{t.requester}</Cell>
                    <Cell>{label(t.category)}</Cell>
                    <Cell><Badge tone={statusTone(t.priority)}>{label(t.priority)}</Badge></Cell>
                    <Cell><Badge tone={statusTone(t.status)}>{label(t.status)}</Badge></Cell>
                    <Cell>{t.assignee ?? "Unassigned"}</Cell>
                    <Cell className="text-muted">{new Date(t.updatedAt).toLocaleDateString()}</Cell>
                  </Row>
                ))}
              </DataTable>
            )}
        <div className="mt-4 flex items-center gap-2">
          <Btn disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn>
          <span className="text-sm text-muted">
            Page {page}{tickets.data ? ` · ${tickets.data.meta.total} tickets` : ""}
          </span>
          <Btn disabled={!tickets.data || page * 25 >= tickets.data.meta.total}
            onClick={() => setPage(page + 1)}>Next</Btn>
        </div>
      </Card>
      {selected ? (
        <SupportTicketDrawer ticketId={selected.id} onClose={() => setSelected(null)} />
      ) : null}
    </div>
  );
}
