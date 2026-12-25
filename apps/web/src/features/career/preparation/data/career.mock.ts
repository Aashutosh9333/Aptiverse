import type {Skill,PrepTask,RoadmapStage,Problem,Question,Resource,ResumeData,Suggestion} from "../types/career.types";
export const goal={role:"Junior Full-Stack Developer",summary:"Build production-ready full-stack applications using React, TypeScript, Node.js and PostgreSQL.",stack:["React","TypeScript","Node.js","Express.js","PostgreSQL"],meta:"Entry Level · Full-time · Remote / Hybrid · ₹5–8 LPA",planDays:90,day:24,tasksDone:28,tasksTotal:50,checklist:68,points:"34 of 50 weighted readiness points completed"};
export const roles=["Junior Full-Stack Developer","Frontend Developer (React)","Backend Developer (Node.js)","Software Engineer — Product","Full-Stack Developer (PERN)"];
export const kpis=[{label:"Skill Coverage",value:"8/12",sub:"Target role competencies documented"},{label:"Resume Checklist",value:"75%",sub:"6 of 8 checklist items completed"},{label:"Portfolio Completeness",value:"85%",sub:"Professional portfolio checklist"},{label:"Interview Practice",value:"12",sub:"Completed practice sessions"},{label:"DSA Practice",value:"48/100",sub:"Practice problems completed"}];
export const stages:RoadmapStage[]=[
{id:"s1",title:"Foundation",percent:100,detail:"HTML, CSS, JavaScript and Git fundamentals",milestones:["JavaScript handbook complete","Git workflow documented"]},
{id:"s2",title:"Frontend Engineering",percent:85,detail:"React, TypeScript, responsive UI and state",milestones:["4 portfolio builds","Server Components notes"]},
{id:"s3",title:"Backend Engineering",percent:70,detail:"Node, Express, PostgreSQL, auth and testing",milestones:["REST API & Auth service","Indexing case study"]},
{id:"s4",title:"Engineering Projects",percent:60,detail:"Deployed projects with reviews and evidence",milestones:["2 deployed full-stack projects","README + architecture docs"]},
{id:"s5",title:"Interview Preparation",percent:40,detail:"DSA, system design, behavioral practice",milestones:["48/100 DSA problems","5 mock interviews"]},
{id:"s6",title:"Job Preparation",percent:25,detail:"Resume, applications, referrals and offers",milestones:["ATS resume","Application tracker"]}];
export const skills:Skill[]=[
["JavaScript","Frontend","Intermediate","3 projects, 180+ commits","Documented",true,"Keep revision queue weekly"],
["TypeScript","Frontend","Intermediate","2 full-stack apps","Documented",true,"Add strict-mode case study"],
["React","Frontend","Intermediate","4 portfolio builds","Documented",true,"Document performance work"],
["Node.js","Backend","Intermediate","REST API & Auth service","Documented",true,"Add queue/background job example"],
["Express.js","Backend","Intermediate","API service with validation","Documented",true,"Publish error-handling notes"],
["PostgreSQL","Backend","Intermediate","Schema + migrations in 2 apps","In Progress",false,"Finish indexing case study"],
["Data Structures & Algorithms","Interview","Intermediate","48 / 100 problems","Gap",false,"2 problems daily, pattern-wise"],
["System Design","Interview","Foundational","1 case study","Gap",false,"Weekly design scenario"],
["Testing","Engineering","Foundational","Unit tests in 1 project","In Progress",false,"Add API integration tests"],
["Docker & Deployment","Engineering","Foundational","1 deployed app","In Progress",false,"Deploy second project"],
["Git & GitHub","Engineering","Intermediate","Pinned repos, clean history","Documented",true,"Keep READMEs current"],
["Communication","Professional","Foundational","Self-introduction drafted","Gap",false,"Record weekly mock answers"],
].map((r,i)=>({id:"sk"+i,name:r[0] as string,category:r[1] as string,target:r[2] as string,evidence:r[3] as string,coverage:r[4] as Skill["coverage"],verified:r[5] as boolean,next:r[6] as string}));
export const initialTasks:PrepTask[]=[
{id:"t1",title:"Solve 2 Array & HashMap problems",minutes:45,area:"DSA Practice",done:true,day:"Thu"},
{id:"t2",title:"Review React Server Components notes",minutes:30,area:"Frontend",done:true,day:"Thu"},
{id:"t3",title:"Refine PostgreSQL indexing case study",minutes:45,area:"Backend",done:false,day:"Thu"},
{id:"t4",title:"Update Resume bullet metrics",minutes:30,area:"Resume Builder",done:false,day:"Thu"},
{id:"t5",title:"Mock behavioral Q&A recording",minutes:30,area:"Interview Prep",done:false,day:"Thu"},
{id:"t6",title:"Revise binary search patterns",minutes:30,area:"DSA Practice",done:false,day:"Fri"},
{id:"t7",title:"System design: URL shortener",minutes:60,area:"System Design",done:false,day:"Sat"},
{id:"t8",title:"Polish project README screenshots",minutes:45,area:"Portfolio",done:false,day:"Sun"}];
export const checklist=[{label:"GitHub Profile & Pinned Repos",status:"Completed"},{label:"2 Deployed Full-Stack Projects",status:"In Progress"},{label:"ATS-Verified Engineering Resume",status:"In Progress"},{label:"5 Mock Technical Interviews",status:"Pending"}];
export const upcoming=[{title:"JavaScript Technical Interview",when:"Dec 25 · 45 mins"},{title:"Backend Engineering Mock Interview",when:"Dec 27 · 60 mins"},{title:"System Design Fundamentals",when:"Dec 29 · 45 mins"}];
export const activity=[{day:"Mon",hours:3},{day:"Tue",hours:2.5},{day:"Wed",hours:4},{day:"Thu",hours:3},{day:"Fri",hours:0},{day:"Sat",hours:0},{day:"Sun",hours:0}];
export const modules=[{title:"Resume Builder",value:"75%",percent:75,tab:"resume"},{title:"Portfolio Readiness",value:"85%",percent:85,tab:"portfolio"},{title:"DSA Practice",value:"48/100",percent:48,tab:"practice"},{title:"Interview Preparation",value:"12 sessions",percent:40,tab:"practice"},{title:"System Design",value:"35%",percent:35,tab:"practice"},{title:"Communication Skills",value:"30%",percent:30,tab:"practice"}] as const;
export const problems:Problem[]=[
["Two Sum","Arrays & Hashing","Easy","Solved"],["Valid Anagram","Arrays & Hashing","Easy","Solved"],["Group Anagrams","Arrays & Hashing","Medium","Solved"],["Top K Frequent","Heap","Medium","Attempted"],["Valid Palindrome","Two Pointers","Easy","Solved"],["3Sum","Two Pointers","Medium","Attempted"],["Binary Search","Binary Search","Easy","Solved"],["Search Rotated Array","Binary Search","Medium","Todo"],["Reverse Linked List","Linked List","Easy","Solved"],["Merge Two Lists","Linked List","Easy","Solved"],["Valid Parentheses","Stack","Easy","Solved"],["Daily Temperatures","Stack","Medium","Todo"],["Invert Binary Tree","Trees","Easy","Solved"],["Level Order Traversal","Trees","Medium","Attempted"],["Number of Islands","Graphs","Medium","Todo"],["Climbing Stairs","DP","Easy","Solved"],["Coin Change","DP","Medium","Todo"],["Longest Substring","Sliding Window","Medium","Attempted"],
].map((r,i)=>({id:"p"+i,title:r[0],topic:r[1],difficulty:r[2] as Problem["difficulty"],status:r[3] as Problem["status"],revision:i%4===0}));
export const questions:Question[]=[
["Explain closures with a practical example","JavaScript","Medium","What is a closure, and where have you used one in a project?",true],
["Event loop: microtasks vs macrotasks","JavaScript","Medium","Predict output order and explain why.",true],
["React rendering and keys","React","Medium","Why do keys matter and when does React re-render?",true],
["Design a REST API with auth","Backend","Medium","Endpoints, validation, errors, and token strategy.",false],
["PostgreSQL indexing trade-offs","Backend","Hard","When does an index hurt writes?",false],
["Transactions and isolation","Backend","Hard","Explain ACID with a booking example.",false],
["TypeScript generics in APIs","TypeScript","Medium","Type a generic API response safely.",false],
["Tell me about a difficult bug","Behavioral","Easy","Use STAR: situation, task, action, result.",true],
].map((r,i)=>({id:"q"+i,title:r[0] as string,category:r[1] as string,difficulty:r[2] as string,prompt:r[3] as string,attempted:r[4] as boolean}));
export const resources:Resource[]=[
{id:"r1",title:"JavaScript Interview Handbook",kind:"Handbook",level:"Intermediate",minutes:120,saved:true},
{id:"r2",title:"PostgreSQL Query Practice",kind:"Practice Set",level:"Intermediate",minutes:90,saved:false},
{id:"r3",title:"Engineering Resume Checklist",kind:"Checklist",level:"Beginner",minutes:20,saved:true},
{id:"r4",title:"System Design Fundamentals",kind:"Guide",level:"Foundational",minutes:180,saved:false},
{id:"r5",title:"DSA Patterns Roadmap",kind:"Roadmap",level:"Intermediate",minutes:60,saved:false},
{id:"r6",title:"Behavioral STAR Workbook",kind:"Workbook",level:"Beginner",minutes:45,saved:false}];
export const initialResume:ResumeData={name:"Alex Morgan",title:"Junior Full-Stack Developer",email:"alex.morgan@aptiverse.dev",location:"Pune, India",summary:"Full-stack developer building production-ready web applications with React, TypeScript, Node.js and PostgreSQL. Focused on documented, review-backed engineering work.",skills:"React, TypeScript, Node.js, Express.js, PostgreSQL, REST APIs, Git",experience:"MERN Stack Trainee — built and documented full-stack features with code review.",projects:"Aptiverse learning platform modules; FarmWork-style booking and ledger workflows; REST API & Auth service.",education:"B.E. — Engineering (2020–2024)",certifications:"MERN Stack Internship; JavaScript (Scaler)",links:"github.com/example · linkedin.com/in/example",template:"Classic ATS",targetJob:""};
export const suggestions:Suggestion[]=[
{id:"sg1",title:"Close the DSA gap first",detail:"Add 2 pattern-based problems daily for 14 days; your coverage table shows DSA as the largest gap.",applied:false},
{id:"sg2",title:"Finish PostgreSQL case study",detail:"One indexing case study converts PostgreSQL from In Progress to Documented evidence.",applied:false},
{id:"sg3",title:"Quantify resume bullets",detail:"Add metrics (users, latency, tests) to 3 project bullets before the next application batch.",applied:false}];
export const scenarios=[{title:"URL Shortener",level:"Foundational",focus:"Hashing, redirects, analytics"},{title:"Rate Limiter",level:"Intermediate",focus:"Token bucket, Redis, fairness"},{title:"Notification System",level:"Intermediate",focus:"Queues, retries, fan-out"},{title:"Chat Application",level:"Intermediate",focus:"WebSockets, presence, ordering"}];
export const behavioral=["Tell me about yourself","Describe a difficult bug you fixed","A time you disagreed with a teammate","Why do you want this role?"];
