import type { Project } from "../types/projects.types";

export interface PrerequisiteCheck {
  met: boolean;
  message: string;
}

/** Prerequisite skills declared on the project (server data). */
export function checkProjectPrerequisites(project: Project): PrerequisiteCheck {
  if (project.prerequisiteSkills.length === 0) {
    return { met: true, message: "No formal prerequisites required." };
  }
  return {
    met: true,
    message: `Expected before starting: ${project.prerequisiteSkills.join(", ")}. You can still start and learn as you go.`,
  };
}
