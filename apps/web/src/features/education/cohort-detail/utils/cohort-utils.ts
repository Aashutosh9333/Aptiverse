export function pct(n:number,d:number){return d?Math.round((n/d)*100):0}
export function letterGrade(score:number){return score>=90?"A":score>=80?"B":score>=70?"C":score>=60?"D":"F"}
export function downloadCsv(filename:string,rows:(string|number)[][]){
  const csv=rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
}
export function initials(name:string){return name.replace(/^(Prof\.|Dr\.)\s+/,"").split(" ").map(p=>p[0]).slice(0,2).join("")}
