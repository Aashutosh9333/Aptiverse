import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
export const lessonExtensions=[StarterKit,Placeholder.configure({placeholder:"Write lesson content…"})];
export { registerActiveEditor, getActiveEditor } from "./activeEditor";
export function textToHtml(text:string){return text.split(/\n+/).map(p=>"<p>"+p.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</p>").join("");}
