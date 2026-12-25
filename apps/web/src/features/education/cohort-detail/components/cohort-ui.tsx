"use client";
export {Btn,Card,inputCls,Field,DrawerShell,DialogShell,SampleBadge,StatusBadge,ProgressBar,Avatar,EmptyState,TableWrap,thCls,tdCls} from "../../shared/components/education-ui";
export function SectionTitle({title,detail,action}:{title:string;detail?:string;action?:React.ReactNode}){
  return <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display text-lg font-bold text-ink">{title}</h2>{detail?<p className="mt-0.5 text-sm text-muted">{detail}</p>:null}</div>{action}</div>;
}
export function BarRows({rows,max}:{rows:{label:string;value:number;suffix?:string}[];max?:number}){
  const m=max??Math.max(...rows.map(r=>r.value),1);
  return <div className="space-y-3">{rows.map(r=>(<div key={r.label} className="flex items-center gap-3 text-sm"><span className="w-36 shrink-0 text-muted">{r.label}</span><span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-subtle"><span className="block h-full rounded-full bg-primary-filled" style={{width:`${(r.value/m)*100}%`}}/></span><span className="w-14 text-right font-medium text-ink">{r.value}{r.suffix??""}</span></div>))}</div>;
}
