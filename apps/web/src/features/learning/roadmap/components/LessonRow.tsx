import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, PlayCircle } from "lucide-react";
export function LessonRow({ t, meta, groupStatus }: { t: string; meta: string; groupStatus: string }) {
  const current = t.startsWith("Closures");
  const g = { status: groupStatus };
  return (
    <li className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${current ? "bg-pill/70" : "hover:bg-surface-subtle"}`}>
                                          {g.status === "Completed" ? <CheckCircle2 size={17} className="shrink-0 text-success" />
                                            : current ? <PlayCircle size={17} className="shrink-0 text-primary" />
                                            : <Circle size={17} className="shrink-0 text-muted" />}
                                          <span className={`flex-1 ${current ? "font-bold" : "font-medium"}`}>{t}</span>
                                          <span className="hidden text-xs text-muted sm:block">{meta}</span>
                                          {current ? (
                                            <Link href="/learn/javascript/closures" className="flex items-center gap-1 rounded-lg bg-primary-filled px-3 py-1.5 text-xs font-bold text-white">Continue <ArrowRight size={13} /></Link>
                                          ) : null}
                                        </li>
  );
}
