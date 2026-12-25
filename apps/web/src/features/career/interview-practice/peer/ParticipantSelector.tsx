"use client";
import { useState } from "react";
import { Badge, card } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

const peers = [
  { name: "Priya Sharma", role: "Full-Stack Developer", level: "Intermediate" },
  { name: "Daniel Kim", role: "Senior Software Engineer", level: "Advanced" },
  { name: "Sarah Chen", role: "Staff Platform Engineer", level: "Advanced" },
];
export function ParticipantSelector() {
  const [selected, setSelected] = useState(peers[0].name);
  const mode = useInterviewStore((s) => s.mode);
  if (mode === "live") return (
    <section className={card}>
      <h4 className="mb-2 font-display font-bold text-ink">Choose your interviewer</h4>
      <p className="text-sm text-muted">
        Peer matching is not available yet. Invite a real peer by email below —
        the invitation is attached to this session and they can accept or decline it.
      </p>
    </section>
  );
  return (
    <section className={card}>
      <h4 className="mb-3 font-display font-bold text-ink">Choose your interviewer</h4>
      <div className="grid gap-2 sm:grid-cols-3">
        {peers.map((p) => (
          <button key={p.name} onClick={() => setSelected(p.name)} aria-pressed={selected === p.name}
            className={`rounded-xl border p-3 text-left ${selected === p.name ? "border-primary bg-pill/60" : "border-border"}`}>
            <span className="block text-sm font-semibold text-ink">{p.name}</span>
            <span className="block text-xs text-muted">{p.role}</span>
            <span className="mt-2 block"><Badge>{p.level}</Badge></span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Sample peers. Real peer matching needs scheduling and consent from both sides.</p>
    </section>
  );
}
