import type { PortfolioData, PortfolioProject } from "../../shared/types/portfolio.types";
export type { PortfolioData, PortfolioProject };
export type PublicPortfolioState =
  | "published"
  | "private"
  | "unpublished"
  | "not-found"
  | "loading"
  | "error";
export type PublicDialog = "resume" | "contact" | "share" | "report" | null;

/** Map the API error code to the P19 state (never from the handle string). */
export function stateFromErrorCode(code: string | undefined): PublicPortfolioState {
  if (code === "PROFILE_PRIVATE") return "private";
  if (code === "PROFILE_UNPUBLISHED") return "unpublished";
  if (code === "PROFILE_NOT_FOUND") return "not-found";
  return "error";
}
