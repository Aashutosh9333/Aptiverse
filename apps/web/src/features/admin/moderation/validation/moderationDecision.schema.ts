import { z } from "zod";
export const decisionSchema = z.object({
  findings: z.string().min(20, "Document the findings from the evidence"),
  action: z.enum([
    "No Action", "Request Information", "Educational Guidance", "Request Correction",
    "Warning", "Restrict Visibility", "Remove Content", "Pause Job Listing",
    "Temporary Account Restriction", "Account Suspension", "Escalation", "Decision Reversal",
  ]),
  rationale: z.string().min(20, "Explain how the findings and policies support this action"),
  policyCodes: z.array(z.string()).min(1, "Reference at least one policy"),
});
export const approvalSchema = z.object({
  note: z.string().min(5, "Add an approval note"),
});
