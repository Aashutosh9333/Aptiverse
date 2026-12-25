import { ArrowRight, CheckCircle2, Copy, Target } from "lucide-react";
import { code } from "../data/lesson.mock";
export function LessonContent({ answer, revealed, onAnswer, onToggleRevealed }: { answer: string | null; revealed: boolean; onAnswer: (a: string) => void; onToggleRevealed: () => void }) {
  return (
    <div className="mt-6">
                <section className="rounded-2xl bg-pill/60 p-5">
                  <h2 className="flex items-center gap-2 font-display font-bold"><Target size={18} className="text-primary" />What you&apos;ll learn</h2>
                  <ul className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    {[
                      "How lexical environments store variable bindings",
                      "Why inner functions retain access to outer variables",
                      "Real-world patterns: data privacy & memoization",
                      "Avoiding classic loop closure pitfalls with let",
                    ].map((t) => (
                      <li key={t} className="flex gap-2"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-primary" />{t}</li>
                    ))}
                  </ul>
                </section>

                <h2 id="lexical" className="mt-10 font-display text-2xl font-bold">1. Understanding Lexical Environment</h2>
                <p className="mt-3 leading-relaxed">
                  In JavaScript, every running function, code block, and the script as a whole has an internal hidden associated object known as the <b>Lexical Environment</b>. It consists of two parts: an <i>Environment Record</i> (an object that stores all local variables as its properties) and a reference to the <i>outer lexical environment</i>.
                </p>
                <div className="mt-5 grid items-stretch gap-3 rounded-2xl border border-border bg-canvas p-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
                  {[
                    ["GLOBAL ENVIRONMENT", 'appName: "Aptiverse"\nouter: null'],
                    ["OUTER FUNCTION ENV", "count: 0\nouter: Global Env"],
                    ["INNER FUNCTION ENV", "local: (empty)\nouter: Outer Function Env"],
                  ].map(([title, body], i) => (
                    <div key={title} className="contents">
                      <div className={`rounded-xl border p-4 ${i === 1 ? "border-primary/50 bg-pill/60" : "border-border bg-surface"}`}>
                        <p className="text-[11px] font-bold tracking-wide text-muted">{title}</p>
                        <pre className="mt-2 whitespace-pre-wrap font-mono text-xs leading-relaxed">{body}</pre>
                      </div>
                      {i < 2 ? <ArrowRight className="hidden self-center text-muted sm:block" size={18} /> : null}
                    </div>
                  ))}
                  <p className="text-xs text-muted sm:col-span-5">Scope Chain Resolution: inner functions look up variables in their own record first, then traverse outer references.</p>
                </div>

                <h2 id="closure" className="mt-10 font-display text-2xl font-bold">2. What is a Closure?</h2>
                <p className="mt-3 leading-relaxed">
                  A closure is a function that <b>remembers the variables from where it was created</b>, even after that outer scope has finished executing. Each call to the outer function creates a fresh environment — so two counters never share state.
                </p>
                <div className="mt-5 overflow-hidden rounded-2xl bg-code-surface text-sm">
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs text-white/60">
                    <span className="font-mono">counter.js</span>
                    <button onClick={() => navigator.clipboard?.writeText(code)} className="flex items-center gap-1 hover:text-white"><Copy size={13} />Copy</button>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono leading-relaxed text-[#F1F3F8]">{code}</pre>
                </div>
                <div className="mt-4 rounded-2xl border border-border p-5">
                  <p className="font-display font-bold">Predict the output</p>
                  <p className="mt-1 text-sm text-muted">What do the three console.log calls print?</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {["1, 2, 1", "1, 2, 3", "0, 1, 0"].map((opt) => (
                      <button key={opt} onClick={() => onAnswer(opt)}
                        className={`rounded-[10px] border px-4 py-2 font-mono text-sm font-semibold ${answer === opt ? (opt === "1, 2, 1" ? "border-success bg-success-soft text-success-strong" : "border-error bg-error-soft text-error-strong") : "border-border hover:border-primary"}`}>
                        {opt}
                      </button>
                    ))}
                    <button onClick={onToggleRevealed} className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white">
                      {revealed ? "Hide output" : "Run / Reveal"}
                    </button>
                  </div>
                  {answer ? (
                    <p className={`mt-3 text-sm font-medium ${answer === "1, 2, 1" ? "text-success-strong" : "text-error-strong"}`}>
                      {answer === "1, 2, 1" ? "Correct — each counter has its own count." : "Not quite — counterA and counterB have separate environments."}
                    </p>
                  ) : null}
                  {revealed ? <pre className="mt-3 rounded-xl bg-code-surface p-4 font-mono text-sm text-[#8FF0C8]">{"1\n2\n1"}</pre> : null}
                </div>

                <h2 id="used" className="mt-10 font-display text-2xl font-bold">3. Where Closures Are Used</h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                  <li><b>Data privacy</b> — module pattern, private counters and balances.</li>
                  <li><b>Callbacks &amp; event handlers</b> — handlers remember the data they were created with.</li>
                  <li><b>Memoization</b> — cache expensive results inside a closure.</li>
                  <li><b>Function factories</b> — create specialised functions like <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-sm">makeFilter(type)</code>.</li>
                </ul>

                <h2 id="mistakes" className="mt-10 font-display text-2xl font-bold">4. Common Mistakes</h2>
                <div className="mt-3 rounded-2xl border border-warning/50 bg-warning-soft p-5 text-sm leading-relaxed">
                  <b className="text-warning-strong">Loop + var pitfall:</b> with <code className="font-mono">var</code>, every callback shares one variable and prints the final value. Use <code className="font-mono">let</code> so each iteration gets its own binding.
                </div>

                <h2 id="check" className="mt-10 font-display text-2xl font-bold">Knowledge Check</h2>
                <p className="mt-3">Why does <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-sm">counterB()</code> print 1 instead of 3? Answer in your notes tab, then mark the lesson complete.</p>
              </div>
  );
}
