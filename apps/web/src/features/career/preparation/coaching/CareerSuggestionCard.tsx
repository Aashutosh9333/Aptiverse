"use client";import {btn,Badge} from "../components/career-ui";
import type {Suggestion} from "../types/career.types";
export function CareerSuggestionCard({suggestion,onApply}:{suggestion:Suggestion;onApply:()=>void}){return <div className="rounded-xl border border-border p-3">
 <p className="font-semibold text-ink">{suggestion.title}</p><p className="mt-1 text-sm text-muted">{suggestion.detail}</p>
 {suggestion.applied?<Badge tone="bg-success-soft text-success-strong">Applied</Badge>:
 <button className={btn+" mt-2"} onClick={onApply}>Review &amp; Apply</button>}</div>}
