"use client";
import { CodePlayground } from "./CodePlayground";
import { playgroundCode } from "../data/lesson.mock";

/** Monaco practice editor preloaded with the closures counter exercise. */
export function CodeEditor() {
  return <CodePlayground initialCode={playgroundCode} />;
}
