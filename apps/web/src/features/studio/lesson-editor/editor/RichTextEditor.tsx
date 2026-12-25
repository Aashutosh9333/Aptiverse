"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import { lessonExtensions, registerActiveEditor, textToHtml } from "./EditorExtensions";
export default function RichTextEditor({initialText,onChange,onFocus}:{initialText:string;onChange:(text:string)=>void;onFocus:()=>void}){
  const editor=useEditor({extensions:lessonExtensions,content:textToHtml(initialText),immediatelyRender:false,
    onUpdate:({editor})=>onChange(editor.getText()),
    onFocus:({editor})=>{registerActiveEditor(editor);onFocus();},
    editorProps:{attributes:{class:"prose-sm min-h-[3rem] text-[15px] leading-7 text-ink outline-none [&_code]:rounded [&_code]:bg-surface-subtle [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px]"}}});
  return <EditorContent editor={editor}/>;
}
