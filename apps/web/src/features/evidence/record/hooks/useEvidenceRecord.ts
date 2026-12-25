"use client";
import { useState } from "react";
import type { EvidenceVisibility } from "../types/record.types";

/**
 * P12 evidence-record state: active tab, illustrative visibility and
 * portfolio toggles, and the shared "Copied" confirmation.
 *
 * Store-backed visibility/portfolio/revoke/export-JSON for a live
 * evidence record lives in components/mock/LiveJourney (LiveEvidence);
 * this hook drives the sample record rendered below it.
 */
export function useEvidenceRecord() {
  const [tab, setTab] = useState<string>("Overview");
  const [visibility, setVisibility] = useState<EvidenceVisibility>("Private");
  const [inPortfolio, setInPortfolio] = useState(false);
  const [copied, setCopied] = useState(false);

  const togglePortfolio = () => setInPortfolio(!inPortfolio);

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
  };

  return {
    tab,
    setTab,
    visibility,
    setVisibility,
    inPortfolio,
    togglePortfolio,
    copied,
    copyText,
  };
}
