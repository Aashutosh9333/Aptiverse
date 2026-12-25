import type { Metadata } from "next";
import { ProjectCatalogue } from "@/features/projects/catalogue/ProjectCatalogue";

export const metadata: Metadata = {
  title: "Open-Source Projects",
  description:
    "Browse guided open-source projects and contribution tasks on Aptiverse, claim work, and build verified evidence of your skills.",
  alternates: { canonical: "/projects" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Open-Source Projects | Aptiverse",
    description: "Guided open-source projects and contribution tasks with verified skill evidence.",
    url: "/projects",
    type: "website",
  },
};

export default function Page() { return <ProjectCatalogue />; }
