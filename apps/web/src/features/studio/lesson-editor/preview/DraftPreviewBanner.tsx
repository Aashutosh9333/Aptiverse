"use client";
export default function DraftPreviewBanner({version}:{version:string}){
  return <p className="rounded-[10px] bg-warning-soft px-3 py-2 text-sm text-warning-strong">Draft preview — learners still see the published version. You are viewing draft {version}.</p>;
}
