export interface Readiness { passed: number; total: number; percent: number; canSubmit: boolean; canPublish: boolean }
export interface PublishConfig { version: string; releaseNotes: string; migrateLearners: boolean; notifyLearners: boolean }
