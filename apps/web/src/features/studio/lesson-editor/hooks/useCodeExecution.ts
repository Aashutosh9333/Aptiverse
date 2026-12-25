import { useState } from "react";
import { codeExecutionApi } from "../services/codeExecution.api";
// Preview execution runs in THIS browser tab only and is labelled as such.
// Production must use isolated execution workers — never the API process.
export function useCodeExecution(){
  const [output,setOutput]=useState(""); const [running,setRunning]=useState(false);
  const run=(code:string)=>{ setRunning(true); const lines:string[]=[];
    const fakeConsole={log:(...a:unknown[])=>lines.push(a.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" "))};
    try{ const fn=new Function("console",'"use strict"; return (async()=>{'+code+"})();"); const r=fn(fakeConsole) as Promise<unknown>;
      Promise.resolve(r).then(()=>setOutput(lines.join("\n")||"(no output)")).catch((e:Error)=>setOutput(lines.join("\n")+"\nError: "+e.message)).finally(()=>setRunning(false));
    }catch(e){ setOutput("Error: "+(e as Error).message); setRunning(false); }
  };
  return {output,running,run,remote:codeExecutionApi};
}
