import {ProgressBar} from "../components/cohort-ui";
export function ModuleProgress({module,progress}:{module:string;progress:number}){
  return <li className="flex items-center justify-between gap-3 py-1.5 text-sm"><span className="text-ink">{module}</span><ProgressBar value={progress}/></li>;
}
