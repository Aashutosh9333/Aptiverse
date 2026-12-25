import { Badge } from "../components/SettingsCard";
export function IntegrationPermissionList({ permissions }: { permissions: string[] }) {
  return <div className="mt-2 flex flex-wrap gap-1.5">{permissions.map((p) => <Badge key={p} tone="muted">{p}</Badge>)}</div>;
}
