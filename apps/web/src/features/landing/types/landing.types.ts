export interface Pillar { name: string; desc: string; icon: string; tone: string }
export interface LandingPath { title: string; level: string; modules: number; lessons: number; status: string; live: boolean }
export interface JourneyStep { step: string; desc: string }
export interface SampleProject { title: string; desc: string; tags: readonly string[]; level: string }
export interface SampleTask { title: string; meta: string }
