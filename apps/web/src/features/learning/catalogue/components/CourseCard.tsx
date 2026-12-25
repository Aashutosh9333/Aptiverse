"use client";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useEnrollment } from "../hooks/useEnrollment";
import type { Course } from "../types/catalogue.types";

interface Props { c: Course; grid: boolean; saved: boolean; onToggleSave: (title: string) => void }

export function CourseCard({ c, grid, saved, onToggleSave }: Props) {
  const { isEnrolled, enroll } = useEnrollment();
  return (
    <article className={`rounded-2xl border border-border bg-surface p-5 ${grid ? "flex flex-col" : "flex flex-wrap items-center gap-4"}`}>
                        <div className="flex items-center gap-2.5">
                          <span className={`grid h-9 w-9 place-items-center rounded-lg text-xs font-bold ${c.tone}`}>{c.code}</span>
                          <span className="text-xs font-medium text-muted">{c.category}</span>
                          <button aria-label={`Save ${c.title}`} onClick={() => onToggleSave(c.title)} className="ml-auto text-muted hover:text-primary">
                            <Bookmark size={17} className={saved ? "fill-primary text-primary" : ""} />
                          </button>
                        </div>
                        <h3 className="mt-3.5 font-display text-lg font-bold">{c.title}</h3>
                        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{c.desc}</p>
                        <span className={`mt-3 w-fit rounded-full px-2.5 py-1 text-[11px] font-bold ${c.level === "Advanced" ? "bg-error-soft text-error-strong" : c.level === "Intermediate" ? "bg-pill text-accent-purple" : "bg-pill text-primary-strong"}`}>{c.level}</span>
                        <p className="mt-3 text-xs text-muted">{c.meta}</p>
                        {c.enrolled !== undefined ? (
                          <div className="mt-4">
                            <div className="flex justify-between text-xs"><span className="font-semibold text-success-strong">Enrolled</span><span className="font-bold">{c.enrolled}%</span></div>
                            <div className="mt-1.5 h-2 rounded-full bg-border"><div style={{ width: `${c.enrolled}%` }} className="h-2 rounded-full bg-primary-filled" /></div>
                            <Link href="/learn/javascript/closures" className="mt-3 block rounded-[10px] bg-primary-filled py-2.5 text-center text-sm font-semibold text-white hover:bg-primary-strong">Resume Learning</Link>
                          </div>
                        ) : (
                          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                            <span className="text-sm font-bold text-success-strong">Free</span>
                            <button onClick={() => enroll(c.title)} className="rounded-[10px] border border-border px-4 py-2 text-sm font-semibold hover:border-primary">{isEnrolled(c.title) ? "Enrolled ✓" : "Enroll free"}</button>
                          </div>
                        )}
                      </article>
  );
}
