"use client";
import { useState } from "react";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { InterviewControls } from "../session/InterviewControls";
import { card } from "../components/interview-ui";
import { DesignScenario } from "./DesignScenario";
import { RequirementsPanel } from "./RequirementsPanel";
import { ArchitectureToolbar } from "./ArchitectureToolbar";
import { ArchitectureCanvas, type DesignNode } from "./ArchitectureCanvas";
import { DesignNotes } from "./DesignNotes";
import { TradeOffDiscussion } from "./TradeOffDiscussion";
import { DiagramVersionHistory } from "./DiagramVersionHistory";

let nextId = 5;
const seed: DesignNode[] = ["Client", "Load Balancer", "API Service", "PostgreSQL"].map((kind, i) => ({ id: i + 1, kind, x: 30 + (i % 4) * 175, y: 40 + Math.floor(i / 4) * 110 }));
export function SystemDesignInterview() {
  const [nodes, setNodes] = useState<DesignNode[]>(seed);
  const add = (kind: string) => setNodes((n) => [...n, { id: nextId++, kind, x: 30 + (n.length % 4) * 175, y: 40 + Math.floor(n.length / 4) * 110 }]);
  return (
    <InterviewSessionLayout>
      <DesignScenario />
      <RequirementsPanel />
      <section className={`${card} space-y-4`}>
        <h4 className="font-display font-bold text-ink">Architecture canvas</h4>
        <ArchitectureToolbar onAdd={add} onClear={() => setNodes([])} />
        <ArchitectureCanvas nodes={nodes} onRemove={(id) => setNodes((n) => n.filter((x) => x.id !== id))} />
        <DiagramVersionHistory nodes={nodes} onRestore={setNodes} />
      </section>
      <DesignNotes />
      <TradeOffDiscussion />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
