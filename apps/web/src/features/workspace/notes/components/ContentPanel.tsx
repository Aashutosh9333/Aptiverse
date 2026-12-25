import Link from "next/link";
import { ArrowRight, BookOpen, Copy, ExternalLink, FileText, Lightbulb } from "lucide-react";
import { checklistInit, codeLines } from "../data/notes.mock";

interface Props { active: string; checks: boolean[]; doneCount: number; onToggleCheck: (i: number) => void }

export function ContentPanel({ active, checks, doneCount, onToggleCheck }: Props) {
  return (
    <>
      <h1 className="font-display text-4xl font-bold tracking-tight">{active}</h1>
                    <p className="mt-2 text-sm text-muted">Created: Dec 20, 2026 · Last edited: Today, 10:42 AM · Notebook: <b className="text-ink">JavaScript</b> · Personal note</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-semibold text-primary-strong">javascript</span>
                      <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-semibold text-accent-purple">interview</span>
                      <span className="rounded-full bg-error-soft px-2.5 py-1 text-xs font-semibold text-error-strong">important</span>
                      <button type="button" disabled title="Adding tags is not available yet" className="rounded-full border border-dashed border-border px-2.5 py-1 text-xs font-medium text-muted opacity-60">+ Add Tag</button>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-canvas p-4">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-pill text-primary-strong"><BookOpen size={20} /></span>
                      <div className="min-w-0 flex-1 sm:min-w-52">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Linked Lesson</p>
                        <h2 className="font-display font-bold">Closures &amp; Lexical Environment</h2>
                        <p className="text-sm text-muted">JavaScript Mastery · Full-Stack PERN Developer</p>
                      </div>
                      <Link href="/learn/javascript/closures" className="flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold hover:border-primary">
                        Open Lesson <ExternalLink size={15} />
                      </Link>
                    </div>

                    <h2 className="mt-10 font-display text-2xl font-bold">1. What is a Closure?</h2>
                    <p className="mt-3 text-[17px] leading-relaxed">
                      A <b>closure</b> is the combination of a function bundled together (enclosed) with references to its surrounding state (the <code className="rounded bg-pill px-1.5 py-0.5 font-mono text-sm text-primary-strong">lexical environment</code>). In JavaScript, closures are created every time a function is created, at function creation time.
                    </p>
                    <div className="mt-5 flex gap-3 rounded-2xl border-l-4 border-primary bg-pill/60 p-5">
                      <Lightbulb size={20} className="mt-0.5 shrink-0 text-primary" />
                      <div>
                        <p className="font-display font-bold">Key Concept</p>
                        <p className="mt-1 leading-relaxed text-muted">An inner function retains access to variables from its outer (enclosing) function&apos;s scope even after the outer function has finished executing and its execution context has been popped off the call stack.</p>
                      </div>
                    </div>

                    <h2 className="mt-10 font-display text-2xl font-bold">2. Basic Example</h2>
                    <div className="mt-4 overflow-hidden rounded-2xl border border-border">
                      <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-4 py-2 text-xs">
                        <span className="font-mono font-medium text-muted">closure.js</span>
                        <button onClick={() => navigator.clipboard?.writeText(codeLines.join("\n"))} className="flex items-center gap-1 font-medium text-muted hover:text-ink"><Copy size={13} />Copy</button>
                      </div>
                      <pre className="overflow-x-auto bg-surface p-4 font-mono text-sm leading-6">
                        {codeLines.map((line, i) => (
                          <div key={i} className="flex"><span className="w-8 shrink-0 select-none text-muted">{i + 1}</span><span>{line || " "}</span></div>
                        ))}
                      </pre>
                    </div>
                    <p className="mt-4 font-display font-bold">Explanation:</p>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed text-muted">
                      <li><code className="font-mono text-sm text-ink">createCounter()</code> initializes a local variable <code className="font-mono text-sm text-ink">count</code> set to 0.</li>
                      <li>It returns the inner <code className="font-mono text-sm text-ink">increment</code> function without invoking it immediately.</li>
                      <li>Even after <code className="font-mono text-sm text-ink">createCounter()</code> completes, <code className="font-mono text-sm text-ink">counter</code> maintains a live reference to <code className="font-mono text-sm text-ink">count</code>.</li>
                      <li>Each call to <code className="font-mono text-sm text-ink">counter()</code> mutates and returns the preserved state.</li>
                    </ul>

                    <h2 className="mt-10 font-display text-2xl font-bold">3. Real-World Applications</h2>
                    <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
                      <table className="w-full text-left text-sm">
                        <thead><tr className="border-b border-border bg-surface-subtle">
                          <th className="px-4 py-3 font-display">Use Case</th><th className="px-4 py-3 font-display">Description</th><th className="px-4 py-3 font-display">Example</th>
                        </tr></thead>
                        <tbody className="divide-y divide-border">
                          {[
                            ["Data Privacy", "Encapsulate private variables unavailable from global scope.", "Module pattern, bankBalance"],
                            ["Function Factory", "Generate specialized functions pre-configured with arguments.", "makeMultiplier(factor)"],
                            ["Event Handlers", "Preserve component state inside async callbacks and listeners.", "button.addEventListener(...)"],
                            ["Memoization", "Cache expensive computation results in an enclosed object.", "memoize(expensiveFn)"],
                          ].map(([a, b, c]) => (
                            <tr key={a}><td className="px-4 py-3 font-semibold">{a}</td><td className="px-4 py-3 text-muted">{b}</td><td className="px-4 py-3 font-mono text-xs text-primary-strong">{c}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <h2 className="mt-10 font-display text-2xl font-bold">4. Interview Preparation</h2>
                    <div className="mt-4 rounded-2xl border-l-4 border-accent-purple bg-pill/50 p-5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-purple">Interview Question</p>
                      <p className="mt-2 font-medium">Why does the classic <code className="font-mono text-sm">var</code> loop with setTimeout log 3, 3, 3 instead of 0, 1, 2?</p>
                      <p className="mt-2 leading-relaxed text-muted">Because <code className="font-mono text-sm">var</code> is function-scoped, all three callbacks share the same single binding. Using <code className="font-mono text-sm">let</code> creates a fresh block-scoped lexical environment per iteration.</p>
                    </div>

                    <div className="mt-10 flex items-center justify-between gap-3">
                      <h2 className="font-display text-2xl font-bold">5. Revision Checklist</h2>
                      <span className="text-sm font-semibold text-primary">{doneCount} of 7 revision tasks completed</span>
                    </div>
                    <ul className="mt-4 space-y-2.5">
                      {checklistInit.map((item, i) => (
                        <li key={item}>
                          <label className={`flex cursor-pointer items-center gap-2.5 ${checks[i] ? "text-muted line-through" : "font-medium"}`}>
                            <input type="checkbox" checked={checks[i]}
                              onChange={() => onToggleCheck(i)}
                              className="h-4 w-4 accent-[#4A58E8]" />
                            {item}
                          </label>
                        </li>
                      ))}
                    </ul>

                    <h2 className="mt-10 font-display text-2xl font-bold">6. Related Knowledge</h2>
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                      {["Execution Context & Call Stack", "Scope and Scope Chain", "MDN: Closures", "JavaScript.info: Variable Scope, Closure"].map((r) => (
                        <button key={r} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas p-3.5 text-left text-sm font-medium hover:border-primary">
                          <span className="flex items-center gap-2"><FileText size={16} className="shrink-0 text-primary" />{r}</span>
                          <ArrowRight size={15} className="shrink-0 text-muted" />
                        </button>
                      ))}
                    </div>
    </>
  );
}
