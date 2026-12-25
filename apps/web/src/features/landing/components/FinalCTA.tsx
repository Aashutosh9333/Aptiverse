import Link from "next/link";

export function FinalCTA() {
  return (
    <section className="bg-gradient-to-br from-primary-filled via-primary to-accent-purple text-white">
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Your next chapter starts here.</h2>
        <p className="mx-auto mt-4 max-w-xl text-white/85">Start learning, build something meaningful and become part of a growing technology ecosystem.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/learn" className="rounded-[10px] bg-white px-6 py-3 font-semibold text-primary-strong">Get started free</Link>
          <Link href="/learn" className="rounded-[10px] border border-white/50 px-6 py-3 font-semibold text-white">Explore learning paths</Link>
        </div>
      </div>
    </section>
  );
}
