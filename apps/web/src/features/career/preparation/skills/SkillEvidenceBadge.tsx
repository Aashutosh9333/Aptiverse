"use client";import {Badge} from "../components/career-ui";import type {Coverage} from "../types/career.types";
export function SkillEvidenceBadge({coverage}:{coverage:Coverage}){
 const tone=coverage==="Documented"?"bg-accent-cyan/20 text-ink":coverage==="Gap"?"bg-error-soft text-error-strong":"bg-warning-soft text-warning-strong";
 return <Badge tone={tone}>{coverage}</Badge>}
