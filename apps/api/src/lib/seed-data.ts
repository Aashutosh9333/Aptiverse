// Curated seed catalogue (Phase 1). Served by the API until the database is
// connected; the same shape maps 1:1 to the Prisma Resource/Path/Topic models.
export const resources = [
  { id: "res-mdn-js-guide", source: "MDN Web Docs", title: "JavaScript Guide", type: "Official Documentation", description: "Learn JavaScript fundamentals, functions, objects, promises and advanced language concepts.", level: "Beginner to Advanced", access: "Free", tags: ["JavaScript", "Web Dev"], url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" },
  { id: "res-fcc-rwd", source: "freeCodeCamp", title: "Responsive Web Design", type: "Free Course", description: "Learn HTML, CSS, responsive layouts and accessibility through practical exercises.", level: "Beginner", access: "Free", tags: ["HTML", "CSS"], url: "https://www.freecodecamp.org/learn/2022/responsive-web-design/" },
  { id: "res-react-learn", source: "React", title: "Learn React", type: "Official Documentation", description: "Understand components, state, hooks and modern React application development.", level: "Beginner to Intermediate", access: "Free", tags: ["React", "Frontend"], url: "https://react.dev/learn" },
  { id: "res-ts-handbook", source: "TypeScript", title: "The TypeScript Handbook", type: "Official Documentation", description: "Explore static typing, interfaces, generics and advanced TypeScript concepts.", level: "Intermediate", access: "Free", tags: ["TypeScript", "JavaScript"], url: "https://www.typescriptlang.org/docs/handbook/intro.html" },
  { id: "res-free-books", source: "GitHub", title: "free-programming-books", type: "GitHub Repository", description: "A community-maintained collection of freely available programming books and materials.", level: "All Levels", access: "Open Source Repository", tags: ["Books", "Programming"], url: "https://github.com/EbookFoundation/free-programming-books" },
  { id: "res-odin-fsjs", source: "The Odin Project", title: "Full Stack JavaScript", type: "Free Course", description: "A structured, project-based curriculum for learning full-stack JavaScript development.", level: "Beginner to Advanced", access: "Free", tags: ["JavaScript", "Full Stack"], url: "https://www.theodinproject.com/paths/full-stack-javascript" },
  { id: "res-pg-docs", source: "PostgreSQL", title: "PostgreSQL Documentation", type: "Official Documentation", description: "Explore SQL, relational databases, transactions, indexing and administration.", level: "All Levels", access: "Free", tags: ["PostgreSQL", "Database"], url: "https://www.postgresql.org/docs/" },
  { id: "res-mit-algorithms", source: "MIT OpenCourseWare", title: "Introduction to Algorithms", type: "Free Course Materials", description: "Study algorithmic thinking, data structures and computational problem-solving.", level: "Intermediate to Advanced", access: "Free", tags: ["DSA", "CS"], url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/" },
  { id: "res-system-design", source: "GitHub", title: "System Design Primer", type: "GitHub Repository", description: "Explore scalable system architecture, distributed systems and interview concepts.", level: "Intermediate", access: "Free Repository", tags: ["System Design", "Architecture"], url: "https://github.com/donnemartin/system-design-primer" },
  { id: "res-pro-git", source: "Git", title: "Pro Git", type: "Free Online Book", description: "Understand version control, branching, collaboration and advanced Git workflows.", level: "All Levels", access: "Free Online", tags: ["Git", "Version Control"], url: "https://git-scm.com/book/en/v2" },
  { id: "res-docker-start", source: "Docker", title: "Docker Get Started", type: "Official Documentation", description: "Learn containers, images, Dockerfiles and containerized application development.", level: "Beginner", access: "Free Documentation", tags: ["Docker", "DevOps"], url: "https://docs.docker.com/get-started/" },
  { id: "res-node-intro", source: "Node.js", title: "Introduction to Node.js", type: "Official Documentation", description: "Explore the Node.js runtime, asynchronous programming and server-side JavaScript.", level: "Beginner", access: "Free", tags: ["Node.js", "Backend"], url: "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs" },
];

export const paths = [
  { slug: "javascript", title: "JavaScript for Web Developers", status: "live", modules: ["Fundamentals", "Functions", "Arrays & Objects", "Scope & Closures", "Async JavaScript"] },
  { slug: "full-stack-pern", title: "Full-Stack PERN Developer", status: "live", modules: ["Web Foundations", "JavaScript", "React", "Node & Express", "PostgreSQL"] },
  { slug: "react", title: "React Developer", status: "coming-soon", modules: [] },
  { slug: "postgresql", title: "PostgreSQL & Databases", status: "coming-soon", modules: [] },
];

export const topics = [
  { pathSlug: "javascript", slug: "closures", title: "Closures & Lexical Environment", module: "Scope & Closures", status: "live" },
  { pathSlug: "javascript", slug: "execution-context", title: "Execution Context", module: "Scope & Closures", status: "draft" },
  { pathSlug: "javascript", slug: "event-loop", title: "Event Loop & Microtasks", module: "Async JavaScript", status: "draft" },
];
