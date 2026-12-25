import { PublicNavbar } from "./components/PublicNavbar";
import { HeroSection } from "./components/HeroSection";
import { TechnologyStrip } from "./components/TechnologyStrip";
import { EcosystemSection } from "./components/EcosystemSection";
import { LearningPathsSection } from "./components/LearningPathsSection";
import { LearningJourney } from "./components/LearningJourney";
import { ProjectsSection } from "./components/ProjectsSection";
import { CommunitySection } from "./components/CommunitySection";
import { CareerSection } from "./components/CareerSection";
import { FinalCTA } from "./components/FinalCTA";
import { PublicFooter } from "./components/PublicFooter";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <PublicNavbar />
      <main id="main-content">
        <HeroSection />
        <TechnologyStrip />
        <EcosystemSection />
        <LearningPathsSection />
        <LearningJourney />
        <ProjectsSection />
        <CommunitySection />
        <CareerSection />
        <FinalCTA />
      </main>
      <PublicFooter />
    </div>
  );
}
