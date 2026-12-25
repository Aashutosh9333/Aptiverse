export function AppealEvidence({ evidence }: { evidence: string[] }) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted">Appeal evidence</p>
      <ul className="mt-1 list-disc pl-5 text-sm text-ink">
        {evidence.map((e) => <li key={e}>{e}</li>)}
      </ul>
    </div>
  );
}
