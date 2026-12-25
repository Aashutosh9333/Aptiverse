import { Badge } from "../components/moderation-ui";
export function ResourceSnapshot({ title, fields }: { title: string; fields: { label: string; value: string; changed?: boolean }[] }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="mb-3 font-display text-sm font-bold text-ink">{title}</p>
      <dl className="space-y-2.5 text-sm">
        {fields.map((f) => (
          <div key={f.label}>
            <dt className="text-xs text-muted">{f.label}</dt>
            <dd className={`mt-0.5 ${f.changed ? "font-semibold text-error-strong" : "text-ink"}`}>
              {f.value} {f.changed ? <Badge tone="error">Changed</Badge> : null}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
