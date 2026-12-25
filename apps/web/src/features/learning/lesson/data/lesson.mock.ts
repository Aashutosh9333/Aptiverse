// P05 Interactive Lesson — Closures sample lesson data.
import type { CurriculumGroup, LessonTab } from "../types/lesson.types";

export const groups: CurriculumGroup[] = [
  { title: "01 — JavaScript Fundamentals", state: "done", topics: [] as string[] },
  { title: "02 — Functions & Data Structures", state: "done", topics: [] as string[] },
  {
    title: "03 — JavaScript Internals", state: "current",
    topics: ["Closures & Lexical Environment", "Hoisting and Execution Context", "Call Stack and Memory Heap", "Prototypes and Inheritance", "The this Keyword"],
  },
  { title: "04 — Asynchronous JavaScript", state: "locked", topics: [] as string[] },
];
export const toc: string[] = ["1. Lexical Environment", "2. What is a Closure?", "3. Where Closures Are Used", "4. Common Mistakes", "Knowledge Check"];
export const tabs: LessonTab[] = ["Lesson", "Practice", "Resources", "My Notes", "Discussion"];
export const code = `function createCounter() {
  let count = 0;
  return function () {
    count += 1;
    return count;
  };
}

const counterA = createCounter();
const counterB = createCounter();

console.log(counterA()); // ?
console.log(counterA()); // ?
console.log(counterB()); // ?`;

export const exercises: [string, string][] = [
  ["Create two independent counters", "Prove counterB does not change counterA."],
  ["Private balance with deposit/withdraw", "Hide balance inside a closure; expose only methods."],
  ["Fix the loop closure bug", "Replace var with let and explain the difference."],
];
export const lessonResources: [string, string][] = [
  ["MDN — Closures", "Official reference"],
  ["JavaScript.info — Variable scope, closure", "Deep explanation"],
  ["MDN — Functions", "Official reference"],
];
export const playgroundCode = "function createCounter() {\n  let count = 0;\n  return () => ++count;\n}\n\nconst counterA = createCounter();\nconst counterB = createCounter();\nconsole.log(counterA()); // ?\nconsole.log(counterA()); // ?\nconsole.log(counterB()); // ?";
