// P06 Notes & Workspace — sample notes data.
import { BookOpen, Clock, Code2, FileText, Star, Users } from "lucide-react";
import type { Note, QuickNavItem } from "../types/notes.types";

export const initialNotes: Note[] = [
  { title: "JavaScript Closures", excerpt: "A closure is a function combined with its lexical environment...", when: "Today 10:42 AM", pinned: true, tags: ["javascript", "interview"] },
  { title: "JavaScript Interview Questions", excerpt: "Top 50 conceptual and coding questions covering hoisting, this...", when: "Yesterday", pinned: true },
  { title: "Execution Context", excerpt: "Global & Function execution phases, call stack...", when: "Dec 22" },
  { title: "Event Loop & Microtasks", excerpt: "Macrotask queue vs Microtask queue priority...", when: "Dec 21" },
  { title: "Array Methods Cheatsheet", excerpt: "map, filter, reduce, flatMap, and toSorted...", when: "Dec 19" },
  { title: "Scope and Scope Chain", excerpt: "Lexical scoping, block scope with let/const...", when: "Dec 18" },
  { title: "Promises & Async/Await", excerpt: "Promise.all, Promise.allSettled, error handling...", when: "Dec 15" },
  { title: "Prototypes and Inheritance", excerpt: "__proto__, Object.create, ES6 class sugar...", when: "Dec 12" },
];
export const quickNav: QuickNavItem[] = [
  ["All Notes", "48", FileText], ["Recent", "12", Clock], ["Favorites", "8", Star],
  ["Code Snippets", "16", Code2], ["Linked Lessons", "24", BookOpen], ["Shared with Me", "3", Users],
];
export const notebooks: readonly (readonly [string, number])[] = [["HTML & CSS", 8], ["JavaScript", 12], ["TypeScript", 5], ["React.js", 7], ["Node.js & Express", 4], ["PostgreSQL", 6]];
export const checklistInit: string[] = [
  "Understand lexical scoping vs dynamic scoping",
  "Implement a private counter using closures",
  "Solve the classic var-in-loop setTimeout problem",
  "Write a generic memoize() helper function",
  "Implement debounce() and throttle() from scratch",
  "Identify memory leak pitfalls with detached DOM closures",
  "Review garbage collection behavior for unused variables",
];
export const codeLines: string[] = [
  "function createCounter() {",
  "  let count = 0;",
  "  return function increment() {",
  "    count += 1;",
  "    return count;",
  "  };",
  "}",
  "",
  "const counter = createCounter();",
  "console.log(counter()); // 1",
  "console.log(counter()); // 2",
];

export const initialMarkdown = "# JavaScript Closures\n\nA **closure** is a function bundled with its lexical environment.\n\n## Basic Example\n\n```js\nfunction createCounter() {\n  let count = 0;\n  return () => ++count;\n}\n```\n\n- [[Scope and Scope Chain]]\n- [[Execution Context]]";
