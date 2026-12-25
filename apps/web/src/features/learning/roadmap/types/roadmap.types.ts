export type ModuleStatus = "completed" | "progress" | "notstarted";
export interface RoadmapModule { n: string; title: string; meta: string; status: ModuleStatus }
export interface RoadmapPhase { title: string; progress: string; modules: RoadmapModule[] }
export interface TopicGroupData { title: string; status: string; topics: string[][] }
