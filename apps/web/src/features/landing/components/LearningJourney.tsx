import { journey } from "../data/landing.mock";
import { SectionHeading } from "./SectionHeading";

export function LearningJourney() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <SectionHeading kicker="How it works" title="Your journey from learning to opportunity." />
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {journey.map((j, i) => (
          <li key={j.step} className="relative rounded-2xl border border-border bg-surface p-6">
            <span className={`grid h-10 w-10 place-items-center rounded-full font-display font-bold text-white ${i === journey.length - 1 ? "bg-success" : "bg-primary-filled"}`}>{i + 1}</span>
            <h3 className="mt-4 font-display font-bold">{j.step}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{j.desc}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
