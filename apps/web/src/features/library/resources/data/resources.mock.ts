import { Bookmark, BookOpen, CheckCircle2, Folder, type LucideIcon } from "lucide-react";
import type { Resource } from "../types/resource.types";

// Curated sample catalogue — same 12 resources served by GET /api/v1/resources.
export const resources: Resource[] = [
  { source: "MDN Web Docs", initials: "M", title: "JavaScript Guide", type: "Official Documentation", desc: "Learn JavaScript fundamentals, functions, objects, promises and advanced language concepts.", level: "Beginner to Advanced", access: "Free", tags: ["JavaScript", "Web Dev"], url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" },
  { source: "freeCodeCamp", initials: "fC", title: "Responsive Web Design", type: "Free Course", desc: "Learn HTML, CSS, responsive layouts and accessibility through practical exercises.", level: "Beginner", access: "Free", tags: ["HTML", "CSS"], url: "https://www.freecodecamp.org/learn/2022/responsive-web-design/" },
  { source: "React", initials: "R", title: "Learn React", type: "Official Documentation", desc: "Understand components, state, hooks and modern React application development.", level: "Beginner to Intermediate", access: "Free", tags: ["React", "Frontend"], url: "https://react.dev/learn" },
  { source: "TypeScript", initials: "TS", title: "The TypeScript Handbook", type: "Official Documentation", desc: "Explore static typing, interfaces, generics and advanced TypeScript concepts.", level: "Intermediate", access: "Free", tags: ["TypeScript", "JavaScript"], url: "https://www.typescriptlang.org/docs/handbook/intro.html" },
  { source: "GitHub", initials: "GH", title: "free-programming-books", type: "GitHub Repository", desc: "A community-maintained collection of freely available programming books and materials.", level: "All Levels", access: "Open Source Repository", tags: ["Books", "Programming"], url: "https://github.com/EbookFoundation/free-programming-books" },
  { source: "The Odin Project", initials: "OP", title: "Full Stack JavaScript", type: "Free Course", desc: "A structured, project-based curriculum for learning full-stack JavaScript development.", level: "Beginner to Advanced", access: "Free", tags: ["JavaScript", "Full Stack"], url: "https://www.theodinproject.com/paths/full-stack-javascript" },
  { source: "PostgreSQL", initials: "PG", title: "PostgreSQL Documentation", type: "Official Documentation", desc: "Explore SQL, relational databases, transactions, indexing and administration.", level: "All Levels", access: "Free", tags: ["PostgreSQL", "Database"], url: "https://www.postgresql.org/docs/" },
  { source: "MIT OpenCourseWare", initials: "MIT", title: "Introduction to Algorithms", type: "Free Course Materials", desc: "Study algorithmic thinking, data structures and computational problem-solving.", level: "Intermediate to Advanced", access: "Free", tags: ["DSA", "CS"], url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/" },
  { source: "GitHub", initials: "GH", title: "System Design Primer", type: "GitHub Repository", desc: "Explore scalable system architecture, distributed systems and interview concepts.", level: "Intermediate", access: "Free Repository", tags: ["System Design", "Architecture"], url: "https://github.com/donnemartin/system-design-primer" },
  { source: "Git", initials: "G", title: "Pro Git", type: "Free Online Book", desc: "Understand version control, branching, collaboration and advanced Git workflows.", level: "All Levels", access: "Free Online", tags: ["Git", "Version Control"], url: "https://git-scm.com/book/en/v2" },
  { source: "Docker", initials: "D", title: "Docker Get Started", type: "Official Documentation", desc: "Learn containers, images, Dockerfiles and containerized application development.", level: "Beginner", access: "Free Documentation", tags: ["Docker", "DevOps"], url: "https://docs.docker.com/get-started/" },
  { source: "Node.js", initials: "N", title: "Introduction to Node.js", type: "Official Documentation", desc: "Explore the Node.js runtime, asynchronous programming and server-side JavaScript.", level: "Beginner", access: "Free", tags: ["Node.js", "Backend"], url: "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs" },
];
export const recommended: Resource[] = [
  { source: "MDN Web Docs", initials: "M", title: "JavaScript Closures", type: "Official Documentation", desc: "Related lesson: Closures & Lexical Environment", level: "Intermediate", access: "Free", tags: ["JavaScript"], url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures" },
  { source: "JavaScript.info", initials: "JS", title: "Variable Scope and Closures", type: "Interactive Tutorial", desc: "JavaScript · Free", level: "Intermediate", access: "Free", tags: ["JavaScript"], url: "https://javascript.info/closure" },
  { source: "PostgreSQL", initials: "PG", title: "PostgreSQL Documentation", type: "Official Documentation", desc: "Database · Free", level: "All Levels", access: "Free", tags: ["Database"], url: "https://www.postgresql.org/docs/" },
];
export const typeFilters = ["All Resources", "Official Documentation", "Free Courses", "Video Tutorials", "Books & eBooks", "Technical Articles", "GitHub Repositories", "Research Papers", "Cheatsheets", "Developer Tools", "Interactive Tutorials"];
export const topicFilters = ["Frontend Development", "Backend Development", "Full-Stack Development", "Programming Languages", "Databases", "Data Structures & Algorithms", "System Design", "Computer Science", "DevOps & Cloud", "AI & Machine Learning", "Cybersecurity", "Software Engineering"];
export const chips = ["All Topics", "JavaScript", "React", "TypeScript", "Node.js", "PostgreSQL", "DSA", "System Design", "DevOps", "AI & ML"];
export const tabs = ["Discover", "Saved Resources", "My Collections", "Recently Viewed", "Reading List", "My Submissions"];

// Open Resource Finder (P07 hero search) options.
export const finderModes = ["Library Search", "Discover on Web"];
export const finderSuggestions = ["React Hooks", "JavaScript Closures", "PostgreSQL", "System Design", "DSA Roadmap", "Docker for Beginners"];
export const finderSources = ["Documentation", "GitHub", "Courses", "Videos", "Books", "Research"];
export const defaultFinderSources = ["Documentation", "GitHub", "Courses", "Books"];

export type LibraryStat = { icon: LucideIcon; value: string; label: string; sub: string };
export const libraryStats: LibraryStat[] = [
  { icon: Bookmark, value: "48", label: "Saved Resources", sub: "6 added this week" },
  { icon: Folder, value: "08", label: "My Collections", sub: "Organized by goal" },
  { icon: BookOpen, value: "12", label: "Currently Learning", sub: "In progress" },
  { icon: CheckCircle2, value: "24", label: "Resources Completed", sub: "Keep going" },
];

// Collapsible filter groups shown under Resource Type / Topics in the sidebar.
export const collapsibleFilterGroups = ["Difficulty", "Language", "Access Type", "Source Quality", "Resource Format"];

export const yourCollections = [
  { title: "Full-Stack Development", count: "18 resources", tone: "bg-pill text-primary-strong" },
  { title: "JavaScript Mastery", count: "12 resources", tone: "bg-warning-soft text-warning-strong" },
  { title: "Interview Preparation", count: "8 resources", tone: "bg-pill text-accent-purple" },
  { title: "System Design", count: "10 resources", tone: "bg-pill text-accent-cyan" },
];

export const curatedCollections = [
  { title: "Frontend Developer Starter Kit", tags: "HTML · CSS · JavaScript · React · TypeScript", count: "24 resources" },
  { title: "Backend Engineering Essentials", tags: "Node.js · Express.js · PostgreSQL · REST APIs · Authentication", count: "18 resources" },
  { title: "Computer Science Foundations", tags: "DSA · Operating Systems · Networking · Database Systems", count: "32 resources" },
];
