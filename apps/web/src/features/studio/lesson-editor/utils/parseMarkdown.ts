import type { ContentBlock } from "../types/contentBlock.types";
let seq=0; const nid=()=>"blk-md-"+(++seq)+"-"+Date.now();
export function parseMarkdown(md:string):ContentBlock[]{
  const lines=md.split("\n"); const blocks:ContentBlock[]=[]; let i=0;
  while(i<lines.length){
    const line=lines[i];
    if(!line.trim()){i++;continue;}
    if(line.startsWith("# ")){i++;continue;}
    if(line.startsWith("## ")){blocks.push({id:nid(),type:"heading",title:line.slice(3).trim()});i++;continue;}
    if(line.startsWith("```")){
      const lang=line.slice(3).trim(); const buf:string[]=[]; i++;
      while(i<lines.length&&!lines[i].startsWith("```")){buf.push(lines[i]);i++;}
      i++;
      if(lang==="mermaid") blocks.push({id:nid(),type:"diagram",title:"Diagram",source:buf.join("\n")});
      else blocks.push({id:nid(),type:"code",language:lang||"javascript",code:buf.join("\n")});
      continue;
    }
    if(line.startsWith("> ")){blocks.push({id:nid(),type:"callout",variant:"info",title:"Note",text:line.slice(2).replace(/\*\*/g,"")});i++;continue;}
    if(line.startsWith("|")){
      const rows:string[][]=[];
      while(i<lines.length&&lines[i].startsWith("|")){const cells=lines[i].split("|").slice(1,-1).map(c=>c.trim()); if(!cells.every(c=>/^-+$/.test(c))) rows.push(cells); i++;}
      blocks.push({id:nid(),type:"table",rows}); continue;
    }
    if(line.startsWith("- ")){
      const items:string[]=[];
      while(i<lines.length&&lines[i].startsWith("- ")){items.push(lines[i].slice(2));i++;}
      blocks.push({id:nid(),type:"summary",title:"Key points",items}); continue;
    }
    const buf=[line]; i++;
    while(i<lines.length&&lines[i].trim()&&!/^(#|```|>|\||- )/.test(lines[i])){buf.push(lines[i]);i++;}
    blocks.push({id:nid(),type:"paragraph",text:buf.join(" ")});
  }
  return blocks;
}
