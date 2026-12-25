import type { ContentBlock } from "../types/contentBlock.types";
export function blockToMarkdown(b:ContentBlock):string{
  switch(b.type){
    case "heading": return "## "+(b.title??"");
    case "code": case "terminal": return "```"+(b.language??"")+"\n"+(b.code??"")+"\n```";
    case "callout": return "> **"+(b.title??"Note")+":** "+(b.text??"");
    case "table": return (b.rows??[]).map((r,i)=>"| "+r.join(" | ")+" |"+(i===0?"\n|"+r.map(()=>" --- ").join("|")+"|":"")).join("\n");
    case "image": return "!["+(b.caption??b.title??"") +"]("+(b.url??"")+")";
    case "summary": return "### "+(b.title??"Summary")+"\n"+(b.items??[]).map(i=>"- "+i).join("\n");
    case "diagram": return "```mermaid\n"+(b.source??"")+"\n```";
    case "quiz": return "### Quiz: "+(b.title??"")+"\n"+(b.text??"")+"\n"+(b.options??[]).map((o,i)=>"- "+(i===b.answer?"[x] ":"[ ] ")+o).join("\n");
    case "resource": return "- ["+(b.title??"Resource")+"]("+(b.url??"")+")";
    default: return (b.title?"### "+b.title+"\n":"")+(b.text??b.code??"");
  }
}
export function convertToMarkdown(title:string,blocks:ContentBlock[]):string{return "# "+title+"\n\n"+blocks.map(blockToMarkdown).join("\n\n")+"\n";}
