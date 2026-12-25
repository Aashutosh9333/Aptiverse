"use client";import {PortfolioChecklist} from "./PortfolioChecklist";import {ProjectReadinessCard} from "./ProjectReadinessCard";
import {EvidenceReadiness} from "./EvidenceReadiness";import {PortfolioRecommendations} from "./PortfolioRecommendations";import {card} from "../components/career-ui";
export function PortfolioReadiness(){return <div className="space-y-4"><section className={card}>
 <h3 className="font-display text-lg font-bold text-ink">Portfolio Readiness · 85%</h3>
 <p className="text-sm text-muted">Projects, documentation and valid engineering evidence (sample).</p></section>
 <div className="grid gap-4 lg:grid-cols-2"><PortfolioChecklist/><EvidenceReadiness/></div>
 <div className="grid gap-4 md:grid-cols-3">
 <ProjectReadinessCard title="Full-Stack PERN App" percent={90} note="Deployed, documented, evidence linked."/>
 <ProjectReadinessCard title="REST API & Auth Service" percent={85} note="Tests present; add rate-limit notes."/>
 <ProjectReadinessCard title="Engineering Portfolio Site" percent={70} note="Screenshots and case studies pending."/></div>
 <PortfolioRecommendations/></div>}
