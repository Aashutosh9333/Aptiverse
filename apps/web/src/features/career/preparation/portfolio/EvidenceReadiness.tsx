"use client";import {card,Badge} from "../components/career-ui";
export function EvidenceReadiness(){const rows=[["EVD-2026-101 · Auth service review","Valid"],["EVD-2026-104 · API design review","Valid"],["EVD-2026-077 · Earlier submission","Revoked — do not share"]];
 return <section className={card}><h4 className="font-semibold text-ink">Engineering Evidence Preparation</h4>
 <p className="text-sm text-muted">Only valid, review-backed evidence should be attached to applications.</p>
 <div className="mt-2 space-y-2">{rows.map(([a,b])=><p key={a} className="flex justify-between text-sm text-ink">{a}<Badge tone={b==="Valid"?"bg-success-soft text-success-strong":"bg-error-soft text-error-strong"}>{b}</Badge></p>)}</div></section>}
