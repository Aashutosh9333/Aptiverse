import type {
  PortfolioSectionName,
  PortfolioVisibility,
} from "../types/portfolio.types";

// UI vocabulary only (B04): no sample portfolio data lives here anymore.
export const PORTFOLIO_SECTIONS: PortfolioSectionName[] = [
  "Profile & Introduction",
  "About Me",
  "Technical Skills",
  "Featured Projects",
  "Engineering Evidence",
  "Open-Source Contributions",
  "Work Experience",
  "Education",
  "Certifications",
  "Resume & Links",
  "Contact",
];

export const SECTION_KEYS: Record<PortfolioSectionName, string> = {
  "Profile & Introduction": "profile",
  "About Me": "about",
  "Technical Skills": "skills",
  "Featured Projects": "projects",
  "Engineering Evidence": "evidence",
  "Open-Source Contributions": "contributions",
  "Work Experience": "experience",
  Education: "education",
  Certifications: "certifications",
  "Resume & Links": "resume",
  Contact: "contact",
};

export const VISIBILITY_OPTIONS: PortfolioVisibility[] = [
  "Public",
  "Shared link only",
  "Private",
];
export const ACCENT_OPTIONS = ["Indigo", "Purple", "Cyan"];
export const STATUS_OPTIONS = [
  "Open to Opportunities",
  "Open to Freelance",
  "Not Looking",
];
