"use client";import {input,card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function SelfIntroductionEditor(){const{intro,set}=usePrep();
 return <section className={card}><h4 className="font-semibold text-ink">Self-Introduction</h4>
 <textarea rows={5} className={input+" mt-2"} value={intro} onChange={e=>set({intro:e.target.value})}/>
 <p className="mt-1 text-xs text-muted">{intro.trim().split(/\s+/).length} words · aim for 60–90 seconds spoken</p></section>}
