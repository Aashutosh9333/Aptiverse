import { Badge } from "../components/SettingsCard";
export function CurrentSessionIndicator({ current }: { current: boolean }) {
  return current ? <Badge tone="cyan">This device</Badge> : null;
}
