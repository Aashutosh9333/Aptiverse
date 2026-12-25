export interface ModerationAppeal {
  id: string; appellant: string; submittedAt: string; status: "Pending" | "Upheld" | "Reversed";
  grounds: string; evidence: string[]; decisionNote?: string; decidedBy?: string;
}
