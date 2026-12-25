"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import ParagraphBlock from "../blocks/ParagraphBlock";
import HeadingBlock from "../blocks/HeadingBlock";
import CodeBlock from "../blocks/CodeBlock";
import CalloutBlock from "../blocks/CalloutBlock";
import TableBlock from "../blocks/TableBlock";
import ImageBlock from "../blocks/ImageBlock";
import VideoBlock from "../blocks/VideoBlock";
import DiagramBlock from "../blocks/DiagramBlock";
import TerminalBlock from "../blocks/TerminalBlock";
import FileTreeBlock from "../blocks/FileTreeBlock";
import QuizBlock from "../blocks/QuizBlock";
import ExerciseBlock from "../blocks/ExerciseBlock";
import ResourceBlock from "../blocks/ResourceBlock";
import SummaryBlock from "../blocks/SummaryBlock";
export default function ContentBlockRenderer({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  switch(block.type){
    case "heading": return <HeadingBlock block={block} readOnly={readOnly}/>;
    case "code": return <CodeBlock block={block} readOnly={readOnly}/>;
    case "callout": return <CalloutBlock block={block} readOnly={readOnly}/>;
    case "table": return <TableBlock block={block} readOnly={readOnly}/>;
    case "image": return <ImageBlock block={block} readOnly={readOnly}/>;
    case "video": return <VideoBlock block={block} readOnly={readOnly}/>;
    case "diagram": return <DiagramBlock block={block} readOnly={readOnly}/>;
    case "terminal": return <TerminalBlock block={block} readOnly={readOnly}/>;
    case "file-tree": return <FileTreeBlock block={block} readOnly={readOnly}/>;
    case "quiz": return <QuizBlock block={block} readOnly={readOnly}/>;
    case "exercise": return <ExerciseBlock block={block} readOnly={readOnly}/>;
    case "resource": return <ResourceBlock block={block} readOnly={readOnly}/>;
    case "summary": return <SummaryBlock block={block} readOnly={readOnly}/>;
    default: return <ParagraphBlock block={block} readOnly={readOnly}/>;
  }
}
