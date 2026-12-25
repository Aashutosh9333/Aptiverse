import type { MemberRole } from "../../types/research.types";
const rows: Array<[string, Record<MemberRole, boolean>]> = [
  ["View shared papers & metadata", { owner: true, editor: true, viewer: true }],
  ["Add / remove papers", { owner: true, editor: true, viewer: false }],
  ["Edit collection details", { owner: true, editor: true, viewer: false }],
  ["Invite & manage members", { owner: true, editor: false, viewer: false }],
  ["Delete collection", { owner: true, editor: false, viewer: false }],
  ["See other members' private notes", { owner: false, editor: false, viewer: false }],
];
export function CollectionPermissions() {
  const roles: MemberRole[] = ["owner", "editor", "viewer"];
  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-subtle">
            <th scope="col" className="p-3 font-semibold text-ink">Permission</th>
            {roles.map((r) => <th key={r} scope="col" className="p-3 font-semibold capitalize text-ink">{r}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(([label, perms]) => (
            <tr key={label}>
              <th scope="row" className="p-3 font-medium text-ink">{label}</th>
              {roles.map((r) => (
                <td key={r} className={perms[r] ? "p-3 font-semibold text-success-strong" : "p-3 text-muted"}>
                  {perms[r] ? "Allowed" : "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
