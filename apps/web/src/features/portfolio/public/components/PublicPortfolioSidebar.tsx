import type { PortfolioData } from "../../shared/types/portfolio.types";
import { PublicSkillGroup } from "./PublicSkillGroup";
import { ProfessionalLinksCard } from "./ProfessionalLinksCard";
import { PublicResumeCard } from "./PublicResumeCard";
import { DeveloperContactCard } from "./DeveloperContactCard";

export function PublicPortfolioSidebar({ data, onResume, onDownloadResume, onContact, onLinkedIn }: {
  data: PortfolioData; onResume: () => void; onDownloadResume: () => void;
  onContact: () => void; onLinkedIn: () => void;
}) {
  return (
    <aside className="space-y-4">
      <article className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display font-bold">Technical Skills</h2>
        {data.skillGroups.map((g) => <PublicSkillGroup key={g.group} group={g} />)}
        <p className="mt-3 text-xs text-muted">
          Self-reported = claimed by the developer · Learning-backed = real Aptiverse
          activity · Verified evidence = accepted reviewer-evaluated work.
        </p>
      </article>
      <ProfessionalLinksCard links={data.profile.links} />
      {data.resume ? (
        <PublicResumeCard resume={data.resume} onPreview={onResume} onDownload={onDownloadResume} />
      ) : null}
      <DeveloperContactCard
        availability={data.profile.availability} tags={data.connectTags}
        firstName={data.profile.name.split(" ")[0]} onContact={onContact} onLinkedIn={onLinkedIn}
      />
    </aside>
  );
}
