// B16 seed: original practice catalogue (no scraped proprietary
// content). Targets: 30 coding problems with visible+hidden tests,
// 50 technical, 15 SQL, 10 system-design, 20 behavioral/HR questions,
// 10 templates. Stable ids, idempotent upserts, hidden tests private.
import type { PrismaClient } from "@prisma/client";

// [slug, title, difficulty, topic, statement, examples, hiddenTests]
// IO contract: read stdin, print answer. Deterministic.
type ProblemSeed = [string, string, string, string, string,
  [string, string][], [string, string][]];
const P = (
  slug: string, title: string, difficulty: string, topic: string,
  statement: string, examples: [string, string][], hidden: [string, string][],
): ProblemSeed => [slug, title, difficulty, topic, statement, examples, hidden];

export const PROBLEM_SEEDS: ProblemSeed[] = [
  P("two-sum", "Two Sum", "easy", "Arrays & Hashing",
    "First line: n and target. Second line: n integers. Print indices (0-based, ascending) of two numbers summing to target, space separated. Exactly one solution.",
    [["4 9\n2 7 11 15", "0 1"]], [["3 6\n3 2 4", "1 2"], ["2 6\n3 3", "0 1"], ["5 10\n1 2 3 4 6", "3 4"]]),
  P("valid-anagram", "Valid Anagram", "easy", "Strings",
    "Two lines, lowercase strings s and t. Print YES if t is an anagram of s, else NO.",
    [["anagram\nnagaram", "YES"]], [["rat\ncar", "NO"], ["a\na", "YES"], ["ab\nba", "YES"]]),
  P("reverse-string", "Reverse String", "easy", "Strings",
    "One line string (may contain spaces). Print it reversed.",
    [["hello", "olleh"]], [["abc def", "fed cba"], ["a", "a"]]),
  P("max-subarray", "Maximum Subarray", "medium", "Arrays",
    "First line n. Second line n integers. Print maximum subarray sum.",
    [["9\n-2 1 -3 4 -1 2 1 -5 4", "6"]], [["1\n-5", "-5"], ["5\n1 2 3 4 5", "15"]]),
  P("binary-search", "Binary Search", "easy", "Binary Search",
    "First line: n and target. Second line: n sorted integers. Print index of target or -1.",
    [["6 9\n1 3 5 7 9 11", "4"]], [["3 4\n1 2 3", "-1"], ["1 5\n5", "0"]]),
  P("valid-parentheses", "Valid Parentheses", "easy", "Stacks",
    "One line with ()[]{} characters. Print YES if valid, else NO.",
    [["()[]{}", "YES"]], [["(]", "NO"], ["{[()]}", "YES"], ["(((", "NO"]]),
  P("fizzbuzz", "FizzBuzz", "easy", "Loops",
    "Integer n. Print 1..n each on a new line; multiples of 3 -> Fizz, 5 -> Buzz, both -> FizzBuzz.",
    [["5", "1\n2\nFizz\n4\nBuzz"]], [["15", "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz"]]),
  P("palindrome-number", "Palindrome Number", "easy", "Math",
    "Integer x. Print YES if palindrome, else NO. Negatives are not palindromes.",
    [["121", "YES"]], [["-121", "NO"], ["10", "NO"], ["0", "YES"]]),
  P("merge-sorted", "Merge Sorted Arrays", "easy", "Two Pointers",
    "Line1: n m. Line2: n sorted ints. Line3: m sorted ints. Print merged sorted list space separated.",
    [["3 3\n1 3 5\n2 4 6", "1 2 3 4 5 6"]], [["0 2\n\n1 2", "1 2"], ["2 0\n4 5\n", "4 5"]]),
  P("count-vowels", "Count Vowels", "easy", "Strings",
    "One line string. Print count of vowels (a e i o u, any case).",
    [["hello world", "3"]], [["AEIOU", "5"], ["xyz", "0"]]),
  P("fibonacci", "Fibonacci Number", "easy", "DP",
    "Integer n (0<=n<=60). Print fib(n) with fib(0)=0, fib(1)=1.",
    [["10", "55"]], [["0", "0"], ["1", "1"], ["20", "6765"]]),
  P("climbing-stairs", "Climbing Stairs", "easy", "DP",
    "Integer n. Ways to climb n stairs taking 1 or 2 steps. Print count.",
    [["5", "8"]], [["1", "1"], ["2", "2"], ["10", "89"]]),
  P("single-number", "Single Number", "easy", "Bit Manipulation",
    "Line1 n. Line2 n ints; every element appears twice except one. Print it.",
    [["5\n4 1 2 1 2", "4"]], [["1\n7", "7"], ["3\n2 2 1", "1"]]),
  P("move-zeroes", "Move Zeroes", "easy", "Arrays",
    "Line1 n. Line2 n ints. Move zeroes to end preserving order. Print result.",
    [["5\n0 1 0 3 12", "1 3 12 0 0"]], [["3\n0 0 1", "1 0 0"]]),
  P("contains-duplicate", "Contains Duplicate", "easy", "Hashing",
    "Line1 n. Line2 n ints. Print YES if any duplicate, else NO.",
    [["4\n1 2 3 1", "YES"]], [["3\n1 2 3", "NO"]]),
  P("best-time-stock", "Best Time to Buy and Sell Stock", "easy", "Arrays",
    "Line1 n. Line2 prices. Print max profit from one buy/sell, or 0.",
    [["6\n7 1 5 3 6 4", "5"]], [["5\n7 6 4 3 1", "0"]]),
  P("group-anagrams-count", "Largest Anagram Group", "medium", "Hashing",
    "Line1 n. Next n lines words. Print size of largest anagram group.",
    [["6\neat\ntea\ntan\nate\nnat\nbat", "3"]], [["1\na", "1"]]),
  P("longest-substring", "Longest Substring Without Repeating", "medium", "Sliding Window",
    "One line string. Print length of longest substring without repeating characters.",
    [["abcabcbb", "3"]], [["bbbbb", "1"], ["pwwkew", "3"]]),
  P("product-except-self", "Product of Array Except Self", "medium", "Arrays",
    "Line1 n. Line2 n ints. Print product of all except self for each, space separated.",
    [["4\n1 2 3 4", "24 12 8 6"]], [["3\n2 3 4", "12 8 6"]]),
  P("valid-palindrome", "Valid Palindrome", "easy", "Two Pointers",
    "One line string. Consider alphanumerics only, ignore case. Print YES/NO.",
    [["A man, a plan, a canal: Panama", "YES"]], [["race a car", "NO"]]),
  P("sum-digits", "Sum of Digits", "easy", "Math",
    "Non-negative integer. Print sum of digits.",
    [["12345", "15"]], [["0", "0"], ["999", "27"]]),
  P("gcd", "Greatest Common Divisor", "easy", "Math",
    "Two positive integers a b. Print gcd(a,b).",
    [["12 18", "6"]], [["7 13", "1"], ["100 10", "10"]]),
  P("prime-check", "Prime Check", "easy", "Math",
    "Integer n. Print YES if prime else NO.",
    [["17", "YES"]], [["1", "NO"], ["2", "YES"], ["100", "NO"]]),
  P("sort-colors-count", "Count Sort 0 1 2", "medium", "Sorting",
    "Line1 n. Line2 values in {0,1,2}. Print sorted list.",
    [["6\n2 0 2 1 1 0", "0 0 1 1 2 2"]], [["3\n2 1 0", "0 1 2"]]),
  P("rotate-array", "Rotate Array", "medium", "Arrays",
    "Line1: n k. Line2: n ints. Rotate right by k. Print result.",
    [["7 3\n1 2 3 4 5 6 7", "5 6 7 1 2 3 4"]], [["3 1\n1 2 3", "3 1 2"]]),
  P("missing-number", "Missing Number", "easy", "Arrays",
    "Line1 n. Line2 n distinct ints from 0..n. Print missing one.",
    [["3\n3 0 1", "2"]], [["1\n0", "1"], ["2\n0 1", "2"]]),
  P("majority-element", "Majority Element", "easy", "Arrays",
    "Line1 n. Line2 n ints; one appears > n/2 times. Print it.",
    [["7\n2 2 1 1 1 2 2", "2"]], [["3\n3 2 3", "3"]]),
  P("power-of-two", "Power of Two", "easy", "Bit Manipulation",
    "Integer n. Print YES if power of two else NO.",
    [["16", "YES"]], [["3", "NO"], ["1", "YES"], ["0", "NO"]]),
  P("word-count", "Word Frequency Top", "medium", "Hashing",
    "One line of lowercase words space separated. Print most frequent word; ties -> lexicographically smallest.",
    [["the cat the dog the", "the"]], [["b a b a", "a"]]),
  P("matrix-row-sums", "Matrix Row Sums", "easy", "Matrices",
    "Line1: r c. Next r lines: c ints each. Print row sums space separated.",
    [["2 3\n1 2 3\n4 5 6", "6 15"]], [["1 1\n42", "42"]]),
];

const starter = (title: string) => ({
  javascript: `// ${title}\n// Read stdin, solve, print the answer.\nconst data = require('fs').readFileSync(0, 'utf8');\n// TODO: implement\n`,
  typescript: `// ${title}\nconst data: string = require('fs').readFileSync(0, 'utf8');\n// TODO: implement\n`,
  python: `# ${title}\nimport sys\ndata = sys.stdin.read()\n# TODO: implement\n`,
});

type QSeed = [string, string, string, string, string, string[], string];
const Q = (
  id: string, kind: string, category: string, topic: string,
  prompt: string, options: string[], correct: string,
): QSeed => [id, kind, category, topic, prompt, options, correct];

export const TECHNICAL_SEEDS: QSeed[] = ([
  ["closures", "What does a closure capture?", "Variables from its lexical scope", ["Only global variables", "Variables from its lexical scope", "The call stack", "DOM nodes"]],
  ["event-loop", "In JavaScript, microtasks run…", "Before the next macrotask", ["After rendering only", "Before the next macrotask", "Never", "On a separate thread"]],
  ["var-let", "Which is block-scoped?", "let", ["var", "let", "function declarations only", "none"]],
  ["equality", "What is [] == ![] in JavaScript?", "true", ["true", "false", "TypeError", "undefined"]],
  ["hoisting", "Function declarations are…", "Hoisted with their body", ["Not hoisted", "Hoisted with their body", "Hoisted as undefined", "Block scoped always"]],
  ["this-arrow", "Arrow functions get `this` from…", "The enclosing scope", ["The caller", "The enclosing scope", "window always", "The first argument"]],
  ["promise-states", "A promise can be…", "Pending, fulfilled, or rejected", ["Open or closed", "Pending, fulfilled, or rejected", "Sync or async", "Resolved twice"]],
  ["react-keys", "React keys help…", "Identify list items across renders", ["Style lists", "Identify list items across renders", "Fetch data", "Memoize components"]],
  ["react-state", "State updates in React are…", "Scheduled and may be batched", ["Always synchronous", "Scheduled and may be batched", "Direct DOM writes", "Forbidden in effects"]],
  ["useeffect", "useEffect with [] runs…", "After first render (and cleanup on unmount)", ["Before render", "After first render (and cleanup on unmount)", "Every render", "Never"]],
  ["virtual-dom", "Virtual DOM diffing compares…", "Previous and next element trees", ["HTML strings", "Previous and next element trees", "CSS files", "Network responses"]],
  ["rest-idempotent", "Which HTTP method is idempotent?", "PUT", ["POST", "PUT", "PATCH always", "CONNECT"]],
  ["http-201", "HTTP 201 means…", "Created", ["OK", "Created", "No content", "Redirect"]],
  ["cors", "CORS is enforced by…", "The browser", ["The server", "The browser", "DNS", "The database"]],
  ["jwt", "A JWT signature provides…", "Integrity, not confidentiality", ["Encryption", "Integrity, not confidentiality", "Compression", "Anonymity"]],
  ["sql-join", "LEFT JOIN returns…", "All left rows plus matches", ["Only matches", "All left rows plus matches", "All right rows", "Cartesian product"]],
  ["sql-index", "An index primarily speeds up…", "Reads at the cost of write overhead", ["Writes", "Reads at the cost of write overhead", "Backups", "Joins only"]],
  ["acid", "ACID 'I' stands for…", "Isolation", ["Integrity", "Isolation", "Indexing", "Immutability"]],
  ["normalization", "Third normal form removes…", "Transitive dependencies", ["All joins", "Transitive dependencies", "Primary keys", "Indexes"]],
  ["big-o", "Binary search time complexity is…", "O(log n)", ["O(n)", "O(log n)", "O(n log n)", "O(1)"]],
  ["hashmap", "Average hash map lookup is…", "O(1)", ["O(n)", "O(1)", "O(log n)", "O(n^2)"]],
  ["stack-queue", "A queue is…", "FIFO", ["LIFO", "FIFO", "Sorted", "Random access"]],
  ["tree-traversal", "In-order traversal of a BST yields…", "Sorted order", ["Level order", "Sorted order", "Reverse order", "Random order"]],
  ["git-rebase", "git rebase does…", "Replays commits onto another base", ["Deletes branches", "Replays commits onto another base", "Merges remotes", "Stashes changes"]],
  ["tcp-udp", "TCP provides…", "Reliable ordered delivery", ["Unreliable datagrams", "Reliable ordered delivery", "Broadcast", "Encryption"]],
  ["dns", "DNS resolves…", "Names to IP addresses", ["Ports to processes", "Names to IP addresses", "MAC to IP", "URLs to HTML"]],
  ["process-thread", "Threads in a process share…", "Memory space", ["Nothing", "Memory space", "File descriptors only", "Registers"]],
  ["deadlock", "Deadlock requires…", "Circular wait among conditions", ["One thread", "Circular wait among conditions", "High CPU", "Network loss"]],
  ["cache", "Cache invalidation is hard because…", "Stale data must be detected everywhere", ["Caches are slow", "Stale data must be detected everywhere", "RAM is small", "TTL is illegal"]],
  ["ts-generics", "TypeScript generics provide…", "Reusable type-safe abstractions", ["Runtime checks", "Reusable type-safe abstractions", "Faster JS", "Reflection"]],
  ["ts-unknown", "unknown vs any: unknown…", "Requires narrowing before use", ["Disables checks", "Requires narrowing before use", "Is never", "Is a string"]],
  ["node-event", "Node.js I/O is mostly…", "Non-blocking via libuv", ["Thread-per-request", "Non-blocking via libuv", "Synchronous", "GPU based"]],
  ["express-mw", "Express middleware signature is…", "(req, res, next)", ["(req, res)", "(req, res, next)", "(next, req)", "(app)"]],
  ["pg-transaction", "PostgreSQL default isolation is…", "Read Committed", ["Serializable", "Read Committed", "Read Uncommitted", "Repeatable Read"]],
  ["xss", "XSS is prevented primarily by…", "Contextual output encoding", ["Hiding URLs", "Contextual output encoding", "Long passwords", "HTTPS only"]],
  ["csrf", "CSRF tokens defend against…", "Forged cross-site requests", ["SQL injection", "Forged cross-site requests", "XSS", "DDoS"]],
  ["sql-injection", "SQL injection is prevented by…", "Parameterized queries", ["Escaping quotes manually", "Parameterized queries", "Hiding errors", "ORM only"]],
  ["docker", "A Docker image is…", "An immutable filesystem + metadata template", ["A VM", "An immutable filesystem + metadata template", "A process", "A network"]],
  ["ci", "CI primarily means…", "Frequent integration with automated checks", ["Continuous incidents", "Frequent integration with automated checks", "Code inspection only", "Cloud install"]],
  ["testing-pyramid", "The testing pyramid favours…", "Many unit, fewer E2E tests", ["Only E2E", "Many unit, fewer E2E tests", "No unit tests", "Manual only"]],
  ["css-flex", "Flexbox main axis is controlled by…", "flex-direction", ["align-items", "flex-direction", "justify-self", "float"]],
  ["html-semantic", "Semantic HTML improves…", "Accessibility and meaning", ["Speed only", "Accessibility and meaning", "SEO only", "Styling"]],
  ["api-versioning", "API versioning helps…", "Evolve contracts without breaking clients", ["Hide bugs", "Evolve contracts without breaking clients", "Reduce latency", "Avoid auth"]],
  ["rate-limit", "Rate limiting protects against…", "Abuse and overload", ["XSS", "Abuse and overload", "CSRF", "Data loss"]],
  ["pagination", "Cursor pagination is better when…", "Data changes frequently", ["Data is static", "Data changes frequently", "Pages are small", "Sorting is random"]],
  ["websocket", "WebSockets provide…", "Full-duplex persistent connection", ["Request-response only", "Full-duplex persistent connection", "UDP streaming", "File transfer only"]],
  ["oauth", "OAuth 2.0 is primarily for…", "Delegated authorization", ["Authentication only", "Delegated authorization", "Encryption", "Sessions"]],
  ["hashing-password", "Passwords should be stored with…", "A slow salted hash (bcrypt/argon2)", ["MD5", "A slow salted hash (bcrypt/argon2)", "Base64", "Plaintext + salt"]],
  ["load-balancer", "A load balancer distributes…", "Traffic across instances", ["Data across disks", "Traffic across instances", "Code across repos", "DNS queries"]],
  ["cdn", "A CDN mainly reduces…", "Latency for static content", ["DB load only", "Latency for static content", "Auth cost", "Build time"]],
] as [string, string, string, string[]][]).map(([slug, prompt, correct, options], i) => Q(
  `tech-${slug}`, "MCQ", i % 3 === 0 ? "FRONTEND" : i % 3 === 1 ? "BACKEND" : "TECHNICAL",
  "Fundamentals", prompt, options, correct,
));

export const SQL_SEEDS: QSeed[] = ([
  ["select-where", "Write SQL: names of users older than 18 from users(name, age).", "SELECT name FROM users WHERE age > 18"],
  ["count-group", "Write SQL: count orders per customer_id from orders.", "SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id"],
  ["join-orders", "Write SQL: user name + order id joining users u and orders o on u.id=o.user_id.", "SELECT u.name, o.id FROM users u JOIN orders o ON u.id = o.user_id"],
  ["left-join", "Write SQL: all users and their orders if any (LEFT JOIN).", "SELECT u.name, o.id FROM users u LEFT JOIN orders o ON u.id = o.user_id"],
  ["having", "Write SQL: customer_ids with more than 5 orders.", "SELECT customer_id FROM orders GROUP BY customer_id HAVING COUNT(*) > 5"],
  ["order-limit", "Write SQL: top 10 products by price desc from products(name, price).", "SELECT name, price FROM products ORDER BY price DESC LIMIT 10"],
  ["distinct", "Write SQL: distinct cities from users.", "SELECT DISTINCT city FROM users"],
  ["update", "Write SQL: set status='active' for user id 7.", "UPDATE users SET status = 'active' WHERE id = 7"],
  ["delete", "Write SQL: delete sessions expired before now.", "DELETE FROM sessions WHERE expires_at < NOW()"],
  ["insert", "Write SQL: insert user (name, email) values ('Asha','asha@example.com').", "INSERT INTO users (name, email) VALUES ('Asha', 'asha@example.com')"],
  ["avg-salary", "Write SQL: average salary per department from employees.", "SELECT department, AVG(salary) FROM employees GROUP BY department"],
  ["second-highest", "Write SQL: second highest salary from employees.", "SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)"],
  ["like", "Write SQL: users whose name starts with 'A'.", "SELECT * FROM users WHERE name LIKE 'A%'"],
  ["between", "Write SQL: orders with total between 100 and 500.", "SELECT * FROM orders WHERE total BETWEEN 100 AND 500"],
  ["index-create", "Write SQL: create index on orders(customer_id).", "CREATE INDEX idx_orders_customer ON orders (customer_id)"],
] as [string, string, string][]).map(([slug, prompt, answer]) => Q(
  `sql-${slug}`, "SQL", "DATABASE", "SQL", prompt, [], answer,
));

export const SYSTEM_DESIGN_SEEDS: QSeed[] = [
  "Design a URL shortener", "Design a rate limiter",
  "Design a notification system", "Design a chat application",
  "Design a news feed", "Design a file storage service",
  "Design a booking system", "Design a search autocomplete",
  "Design a payment ledger", "Design a video streaming platform",
].map((title, i) => Q(
  `sd-${i + 1}`, "SYSTEM_DESIGN", "SYSTEM_DESIGN", "Architecture",
  `${title}. Cover functional/non-functional requirements, capacity, API, data model, architecture, scaling, caching, security, reliability and trade-offs.`,
  [], "",
));

export const BEHAVIORAL_SEEDS: QSeed[] = [
  "Tell me about yourself", "Describe a difficult bug you fixed",
  "A time you disagreed with a teammate", "Why do you want this role?",
  "Describe a project you are proud of", "A time you missed a deadline",
  "How do you handle negative feedback?", "A time you learned a new technology quickly",
  "Describe a conflict and its resolution", "Your greatest strength with an example",
  "A weakness you are improving", "A time you helped a teammate",
  "Describe a failure and what you learned", "How do you prioritise tasks?",
  "A time requirements changed mid-project", "Why should we hire you?",
  "Where do you see yourself in 3 years?", "Describe your ideal team",
  "A time you automated something", "Questions you have for us",
].map((prompt, i) => Q(
  `beh-${i + 1}`, "BEHAVIORAL", i >= 15 ? "HR" : "BEHAVIORAL", "STAR",
  prompt, [], "",
));

export const TEMPLATE_SEEDS = [
  ["coding-sprint", "Coding Sprint", "CODING", "medium", 45, 3],
  ["dsa-patterns", "DSA Patterns", "DSA", "medium", 60, 4],
  ["frontend-round", "Frontend Round", "FRONTEND", "medium", 45, 8],
  ["backend-round", "Backend Round", "BACKEND", "medium", 45, 8],
  ["database-round", "Database Round", "DATABASE", "medium", 40, 6],
  ["system-design-round", "System Design Round", "SYSTEM_DESIGN", "hard", 60, 1],
  ["technical-mixed", "Technical Mixed", "TECHNICAL", "medium", 45, 10],
  ["behavioral-star", "Behavioral STAR", "BEHAVIORAL", "easy", 30, 5],
  ["hr-round", "HR Round", "HR", "easy", 30, 5],
  ["full-mock", "Full Mock Interview", "MOCK", "medium", 90, 8],
] as const;

export async function seedPractice(db: PrismaClient) {
  for (const [slug, title, difficulty, topic, statement, examples, hidden] of PROBLEM_SEEDS) {
    const id = `problem-${slug}`;
    await db.codingProblem.upsert({
      where: { id },
      update: { title, difficulty, topic, statement, examples: examples.map(([input, output]) => ({ input, output })), starterCode: starter(title), status: "published" },
      create: {
        id, slug, title, difficulty, topic, statement,
        inputSpec: "Read all input from stdin exactly as described.",
        outputSpec: "Print only the answer to stdout.",
        constraints: "Deterministic IO; see statement.",
        examples: examples.map(([input, output]) => ({ input, output })),
        starterCode: starter(title), status: "published",
        skills: [topic],
      },
    });
    await db.codingTestCase.deleteMany({ where: { problemId: id } });
    const cases = [
      ...examples.map(([stdin, expectedOutput], i) => ({
        problemId: id, groupName: "examples", stdin, expectedOutput,
        isHidden: false, position: i,
      })),
      ...hidden.map(([stdin, expectedOutput], i) => ({
        problemId: id, groupName: i === 0 ? "basic" : "edge",
        stdin, expectedOutput, isHidden: true, position: 100 + i,
      })),
    ];
    await db.codingTestCase.createMany({ data: cases });
  }
  const questions = [...TECHNICAL_SEEDS, ...SQL_SEEDS, ...SYSTEM_DESIGN_SEEDS, ...BEHAVIORAL_SEEDS];
  for (const [id, kind, category, topic, prompt, options, correct] of questions) {
    await db.practiceQuestion.upsert({
      where: { id },
      update: { kind, category, topic, prompt, options, status: "published" },
      create: {
        id, kind, category, topic, prompt, options,
        title: prompt.slice(0, 80),
        difficulty: category === "SYSTEM_DESIGN" ? "hard" : "medium",
        correctAnswer: correct ? { answer: correct } : undefined,
        status: "published",
      },
    });
  }
  for (const [slug, title, category, difficulty, durationMinutes, questionCount] of TEMPLATE_SEEDS) {
    await db.practiceTemplate.upsert({
      where: { id: `template-${slug}` },
      update: { title, category, difficulty, durationMinutes, questionCount, status: "published" },
      create: {
        id: `template-${slug}`, slug, title, category, difficulty,
        durationMinutes, questionCount, status: "published",
        description: `${title} practice template (platform guidance).`,
      },
    });
  }
  console.log("[seed] B16 practice catalogue (idempotent):", {
    problems: PROBLEM_SEEDS.length, questions: questions.length,
    templates: TEMPLATE_SEEDS.length,
  });
  return { problems: PROBLEM_SEEDS.length, questions: questions.length, templates: TEMPLATE_SEEDS.length };
}
