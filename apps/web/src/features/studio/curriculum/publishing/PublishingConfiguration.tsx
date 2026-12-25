"use client";
import { inputCls, labelCls } from "../components/studio-ui";
export function PublishingConfiguration({ version, setVersion, migrate, setMigrate, notify, setNotify }: {
  version: string; setVersion: (v: string) => void; migrate: boolean; setMigrate: (v: boolean) => void;
  notify: boolean; setNotify: (v: boolean) => void;
}) {
  return (
    <div className="space-y-3">
      <div><label className={labelCls}>Version</label>
        <input className={inputCls} value={version} onChange={(e) => setVersion(e.target.value)} placeholder="v1.4" /></div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={migrate} onChange={(e) => setMigrate(e.target.checked)} />
        Offer migration to enrolled learners
      </label>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
        Notify learners about the update
      </label>
    </div>
  );
}
