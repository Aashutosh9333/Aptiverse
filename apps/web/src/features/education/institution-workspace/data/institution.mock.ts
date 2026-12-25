import type { AcademicEvent, ActivityItem, Announcement, Assessment, AttentionItem, Cohort, CurriculumAssignment, Department, Institution, Instructor, Member, PlacementOutcome, ProjectAssignment, ReportJob, ResearchAssignment, ReviewItem, SkillCoverage, Student } from "../types/institution.types";
/** Fictional sample institution — not a real college, students, or placement record. */
export const SAMPLE_INSTITUTION: Institution = { id: "apex", name: "Apex Institute of Technology", shortName: "AIT", type: "Engineering College", city: "Pune", country: "India", academicYear: "2026–2027" };
export const SAMPLE_KPIS = { students: 1248, studentsActive: 1086, instructors: 48, cohorts: 24, cohortsStarting: 4, completion: 72, projects: 386, projectsCompleted: 214, evidence: 168 };
export const SAMPLE_ACTIVITY: Record<string, { label: string; learners: number; contributors: number }[]> = {
  "7d": [{ label: "Mon", learners: 540, contributors: 150 }, { label: "Tue", learners: 610, contributors: 170 }, { label: "Wed", learners: 590, contributors: 165 }, { label: "Thu", learners: 680, contributors: 190 }, { label: "Fri", learners: 720, contributors: 205 }, { label: "Sat", learners: 430, contributors: 120 }, { label: "Sun", learners: 390, contributors: 105 }],
  "30d": [{ label: "Week 1", learners: 600, contributors: 170 }, { label: "Week 2", learners: 740, contributors: 215 }, { label: "Week 3", learners: 860, contributors: 260 }, { label: "Week 4", learners: 965, contributors: 315 }],
  semester: [{ label: "Aug", learners: 420, contributors: 110 }, { label: "Sep", learners: 610, contributors: 175 }, { label: "Oct", learners: 780, contributors: 230 }, { label: "Nov", learners: 890, contributors: 275 }, { label: "Dec", learners: 965, contributors: 315 }],
};
export const SAMPLE_OUTCOMES = { completed: 720, inProgress: 210, notStarted: 50, paused: 20 };
export const SAMPLE_DEPARTMENTS: Department[] = [
  { id: "cse", name: "Computer Science & Engineering", code: "CSE", head: "Prof. Rahul Mehta", students: 420, activeCohorts: 8, learningCompletion: 78, projectsCompleted: 86, validEvidence: 68 },
  { id: "it", name: "Information Technology", code: "IT", head: "Prof. Neha Kulkarni", students: 280, activeCohorts: 5, learningCompletion: 74, projectsCompleted: 52, validEvidence: 42 },
  { id: "aids", name: "Artificial Intelligence & Data Science", code: "AI&DS", head: "Dr. Priya Sharma", students: 180, activeCohorts: 4, learningCompletion: 76, projectsCompleted: 34, validEvidence: 28 },
  { id: "entc", name: "Electronics & Telecommunication", code: "E&TC", head: "Prof. Sandeep Patil", students: 160, activeCohorts: 3, learningCompletion: 68, projectsCompleted: 22, validEvidence: 16 },
  { id: "mech", name: "Mechanical Engineering", code: "MECH", head: "Prof. Arvind Desai", students: 120, activeCohorts: 2, learningCompletion: 61, projectsCompleted: 12, validEvidence: 8 },
  { id: "civil", name: "Civil Engineering", code: "CIVIL", head: "Prof. Meera Joshi", students: 88, activeCohorts: 2, learningCompletion: 58, projectsCompleted: 8, validEvidence: 6 },
];
export const SAMPLE_COHORTS: Cohort[] = [
  { id: "coh-001", code: "COH-2026-001", name: "Full-Stack Engineering — CSE 2027", departmentId: "cse", instructor: "Prof. Rahul Mehta", students: 64, completion: 76, program: "Full-Stack PERN Developer", activeProjects: 28, status: "Active" },
  { id: "coh-002", code: "COH-2026-002", name: "AI & Machine Learning — 2027", departmentId: "aids", instructor: "Dr. Priya Sharma", students: 48, completion: 62, program: "Machine Learning Engineering", activeProjects: 18, status: "Active" },
  { id: "coh-003", code: "COH-2026-003", name: "Frontend Engineering — IT 2027", departmentId: "it", instructor: "Prof. Neha Kulkarni", students: 56, completion: 84, program: "React & TypeScript Development", activeProjects: 24, status: "Active" },
  { id: "coh-004", code: "COH-2026-004", name: "Backend Systems — CSE 2026", departmentId: "cse", instructor: "Prof. Kavita Rao", students: 52, completion: 71, program: "Node.js & PostgreSQL Systems", activeProjects: 16, status: "Active" },
  { id: "coh-005", code: "COH-2026-005", name: "Embedded IoT — E&TC 2027", departmentId: "entc", instructor: "Prof. Sandeep Patil", students: 40, completion: 0, program: "Embedded Systems Foundations", activeProjects: 0, status: "Starting soon" },
];
const firstNames = ["Aarav", "Sneha", "Rohan", "Priya", "Aditya", "Kavya", "Vikram", "Anjali", "Nikhil", "Pooja", "Sahil", "Rutuja"];
const lastNames = ["Sharma", "Patil", "Deshmukh", "Kulkarni", "Joshi", "Pawar", "Shinde", "More", "Gaikwad", "Chavan", "Jadhav", "Kadam"];
export const SAMPLE_STUDENTS: Student[] = firstNames.map((f, i) => ({
  id: `stu-${i + 1}`, name: `${f} ${lastNames[i]}`, email: `${f.toLowerCase()}.${lastNames[i].toLowerCase()}@student.apex.example`,
  departmentId: SAMPLE_DEPARTMENTS[i % 6].id, cohortId: SAMPLE_COHORTS[i % 4].id, year: ["Third Year", "Final Year", "Second Year"][i % 3],
  status: i === 10 ? "Invited" : i === 11 ? "Paused" : "Active", completion: [82, 76, 64, 91, 58, 73, 88, 45, 69, 79, 0, 34][i],
  projects: [3, 2, 2, 4, 1, 2, 3, 1, 2, 3, 0, 1][i], evidence: [2, 1, 1, 3, 0, 1, 2, 0, 1, 2, 0, 0][i],
  lastActive: ["2h ago", "Today", "Yesterday", "1h ago", "3d ago", "Today", "5h ago", "1w ago", "Yesterday", "4h ago", "—", "2w ago"][i],
}));
export const SAMPLE_INSTRUCTORS: Instructor[] = [
  { id: "ins-1", name: "Prof. Rahul Mehta", email: "rahul.mehta@apex.example", departmentId: "cse", title: "Professor", cohorts: 3, students: 168, reviewsPending: 6, reviewsDone: 42 },
  { id: "ins-2", name: "Dr. Priya Sharma", email: "priya.sharma@apex.example", departmentId: "aids", title: "Associate Professor", cohorts: 2, students: 96, reviewsPending: 4, reviewsDone: 31 },
  { id: "ins-3", name: "Prof. Neha Kulkarni", email: "neha.kulkarni@apex.example", departmentId: "it", title: "Assistant Professor", cohorts: 2, students: 112, reviewsPending: 3, reviewsDone: 28 },
  { id: "ins-4", name: "Prof. Kavita Rao", email: "kavita.rao@apex.example", departmentId: "cse", title: "Assistant Professor", cohorts: 2, students: 104, reviewsPending: 5, reviewsDone: 24 },
  { id: "ins-5", name: "Prof. Sandeep Patil", email: "sandeep.patil@apex.example", departmentId: "entc", title: "Associate Professor", cohorts: 1, students: 40, reviewsPending: 0, reviewsDone: 12 },
  { id: "ins-6", name: "Prof. Arvind Desai", email: "arvind.desai@apex.example", departmentId: "mech", title: "Professor", cohorts: 1, students: 60, reviewsPending: 2, reviewsDone: 9 },
];
export const SAMPLE_CURRICULUM: CurriculumAssignment[] = [
  { id: "cur-1", path: "Full-Stack PERN Developer", cohortId: "coh-001", version: "v2.1", assignedBy: "Prof. Rahul Mehta", dueDate: "Mar 15, 2027", completion: 76, status: "Published" },
  { id: "cur-2", path: "Machine Learning Engineering", cohortId: "coh-002", version: "v1.4", assignedBy: "Dr. Priya Sharma", dueDate: "Apr 2, 2027", completion: 62, status: "Published" },
  { id: "cur-3", path: "React & TypeScript Development", cohortId: "coh-003", version: "v3.0", assignedBy: "Prof. Neha Kulkarni", dueDate: "Feb 28, 2027", completion: 84, status: "Published" },
  { id: "cur-4", path: "Data Structures & Algorithms", cohortId: "coh-004", version: "v2.0", assignedBy: "Academic Coordinator", dueDate: "Jan 30, 2027", completion: 0, status: "Awaiting publication" },
];
export const SAMPLE_PROJECTS: ProjectAssignment[] = [
  { id: "prj-1", title: "Backend API Integration", cohortId: "coh-001", instructor: "Prof. Rahul Mehta", submissions: 41, reviewed: 23, deadline: "Jan 6, 2027", status: "Reviewing" },
  { id: "prj-2", title: "React Performance Optimization", cohortId: "coh-003", instructor: "Prof. Neha Kulkarni", submissions: 38, reviewed: 30, deadline: "Dec 30, 2026", status: "Reviewing" },
  { id: "prj-3", title: "ML Model Evaluation Report", cohortId: "coh-002", instructor: "Dr. Priya Sharma", submissions: 12, reviewed: 4, deadline: "Jan 18, 2027", status: "Open" },
  { id: "prj-4", title: "PostgreSQL Schema Design", cohortId: "coh-004", instructor: "Prof. Kavita Rao", submissions: 52, reviewed: 52, deadline: "Dec 12, 2026", status: "Closed" },
];
export const SAMPLE_ASSESSMENTS: Assessment[] = [
  { id: "asm-1", title: "ML Foundations Assessment", cohortId: "coh-002", questions: 30, attempts: 44, averageScore: 71, status: "Published", dueDate: "Jan 10, 2027" },
  { id: "asm-2", title: "JavaScript Closures Check", cohortId: "coh-001", questions: 15, attempts: 61, averageScore: 78, status: "Published", dueDate: "Dec 28, 2026" },
  { id: "asm-3", title: "React Hooks Practical", cohortId: "coh-003", questions: 20, attempts: 0, averageScore: 0, status: "Draft", dueDate: "Jan 22, 2027" },
];
export const SAMPLE_REVIEWS: ReviewItem[] = [
  { id: "rev-1", student: "Aarav Sharma", project: "Backend API Integration", cohortId: "coh-001", reviewer: "Prof. Rahul Mehta", status: "Awaiting review", submittedAt: "2h ago" },
  { id: "rev-2", student: "Priya Kulkarni", project: "Backend API Integration", cohortId: "coh-001", reviewer: "Prof. Kavita Rao", status: "Accepted", submittedAt: "Yesterday" },
  { id: "rev-3", student: "Vikram Gaikwad", project: "React Performance Optimization", cohortId: "coh-003", reviewer: "Prof. Neha Kulkarni", status: "Changes requested", submittedAt: "Yesterday" },
  { id: "rev-4", student: "Sneha Patil", project: "ML Model Evaluation Report", cohortId: "coh-002", reviewer: "Dr. Priya Sharma", status: "Awaiting review", submittedAt: "5h ago" },
  { id: "rev-5", student: "Rohan Deshmukh", project: "Backend API Integration", cohortId: "coh-001", reviewer: "Prof. Rahul Mehta", status: "Awaiting review", submittedAt: "1d ago" },
];
export const SAMPLE_RESEARCH: ResearchAssignment[] = [
  { id: "res-1", collection: "Transformer Architecture Papers", cohortId: "coh-002", papers: 6, assignedBy: "Dr. Priya Sharma", completion: 54 },
  { id: "res-2", collection: "Distributed Systems Classics", cohortId: "coh-004", papers: 8, assignedBy: "Prof. Kavita Rao", completion: 67 },
  { id: "res-3", collection: "Modern Frontend Engineering", cohortId: "coh-003", papers: 5, assignedBy: "Prof. Neha Kulkarni", completion: 81 },
];
export const SAMPLE_ANNOUNCEMENTS: Announcement[] = [
  { id: "ann-1", title: "Engineering Project Review Week", body: "All engineering cohorts present project submissions for review with assigned instructors.", audience: "All Engineering Cohorts", status: "Published", dateLabel: "Dec 28, 2026 – Jan 3, 2027" },
  { id: "ann-2", title: "Research Paper Reading Challenge", body: "Read and annotate two papers from the assigned collection with your cohort.", audience: "AI & Data Science Department", status: "Scheduled", dateLabel: "Jan 5–20, 2027" },
  { id: "ann-3", title: "Semester 2 Curriculum Updates", body: "Updated learning path versions are now available for all active cohorts.", audience: "All Students", status: "Draft", dateLabel: "Not scheduled" },
];
export const SAMPLE_EVENTS: AcademicEvent[] = [
  { id: "evt-1", title: "Backend API Integration deadline", date: "Jan 6, 2027", kind: "Deadline", cohortId: "coh-001" },
  { id: "evt-2", title: "ML Foundations Assessment", date: "Jan 10, 2027", kind: "Assessment", cohortId: "coh-002" },
  { id: "evt-3", title: "Engineering Project Review Week", date: "Dec 28, 2026", kind: "Review week" },
  { id: "evt-4", title: "Republic Day holiday", date: "Jan 26, 2027", kind: "Holiday" },
  { id: "evt-5", title: "Industry Talk: Production Systems", date: "Jan 15, 2027", kind: "Event" },
];
export const SAMPLE_MEMBERS: Member[] = [
  { id: "mem-1", name: "Dr. Ananya Deshmukh", email: "ananya.deshmukh@apex.example", roleId: "administrator", scope: "Institution", status: "Active" },
  { id: "mem-2", name: "Prof. Rahul Mehta", email: "rahul.mehta@apex.example", roleId: "department-head", scope: "Computer Science & Engineering", status: "Active" },
  { id: "mem-3", name: "Dr. Priya Sharma", email: "priya.sharma@apex.example", roleId: "instructor", scope: "AI & Machine Learning — 2027", status: "Active" },
  { id: "mem-4", name: "Prof. Neha Kulkarni", email: "neha.kulkarni@apex.example", roleId: "instructor", scope: "Frontend Engineering — IT 2027", status: "Active" },
  { id: "mem-5", name: "Suresh Mane", email: "suresh.mane@apex.example", roleId: "placement-coordinator", scope: "Final Year students", status: "Active" },
  { id: "mem-6", name: "External Auditor (sample)", email: "auditor@apex.example", roleId: "auditor", scope: "Read-only reports", status: "Invited" },
];
export const SAMPLE_PLACEMENTS: PlacementOutcome[] = [
  { id: "plc-1", student: "Priya Kulkarni", departmentId: "cse", company: "SampleTech Systems", role: "Junior Full-Stack Developer", status: "Confirmed", source: "Offer letter verified by placement cell" },
  { id: "plc-2", student: "Vikram Gaikwad", departmentId: "it", company: "DemoCloud Labs", role: "Frontend Developer Intern", status: "Confirmed", source: "Employer confirmation received" },
  { id: "plc-3", student: "Aarav Sharma", departmentId: "cse", company: "ExampleSoft", role: "Software Engineer Trainee", status: "Reported", source: "Student-reported, awaiting verification" },
  { id: "plc-4", student: "Sneha Patil", departmentId: "aids", company: "Sample Analytics", role: "Data Engineering Intern", status: "Reported", source: "Student-reported, awaiting verification" },
];
export const SAMPLE_SKILLS: SkillCoverage[] = [
  { skill: "React & TypeScript", students: 486, coverage: 74, evidence: 52 },
  { skill: "Node.js & Express APIs", students: 412, coverage: 68, evidence: 44 },
  { skill: "PostgreSQL & Data Modelling", students: 356, coverage: 61, evidence: 31 },
  { skill: "Machine Learning Foundations", students: 198, coverage: 57, evidence: 24 },
  { skill: "Testing & Code Review", students: 301, coverage: 49, evidence: 17 },
];
export const SAMPLE_ACTIVITY_FEED: ActivityItem[] = [
  { id: "act-1", text: "Prof. Rahul Mehta assigned Backend API Integration", time: "15m ago" },
  { id: "act-2", text: "Dr. Priya Sharma published ML Foundations assessment", time: "42m ago" },
  { id: "act-3", text: "8 engineering submissions received accepted review decisions", time: "1h ago" },
  { id: "act-4", text: "Prof. Neha Kulkarni created React Performance Optimization", time: "2h ago" },
  { id: "act-5", text: "12 students joined", time: "Today" },
  { id: "act-6", text: "An institution administrator updated instructor permissions", time: "Today" },
];
export const SAMPLE_ATTENTION: AttentionItem[] = [
  { id: "att-1", title: "Engineering submissions awaiting review", detail: "18 submissions", action: "Review Queue", view: "reviews" },
  { id: "att-2", title: "Pending student invitations", detail: "12 invitations", action: "Manage Invitations", view: "students" },
  { id: "att-3", title: "Upcoming project deadlines", detail: "6 deadlines within 7 days", action: "View Deadlines", view: "projects" },
  { id: "att-4", title: "Curriculum assignments awaiting publication", detail: "3 assignments", action: "View Curriculum", view: "curriculum" },
];
export const SAMPLE_REPORTS: ReportJob[] = [
  { id: "rep-1", name: "Semester 2 Department Summary", format: "CSV", status: "Completed", createdAt: "Dec 23, 2026" },
  { id: "rep-2", name: "Cohort Completion Report", format: "CSV", status: "Completed", createdAt: "Dec 20, 2026" },
];
export const LEARNING_PATHS = ["Full-Stack PERN Developer", "Machine Learning Engineering", "React & TypeScript Development", "Node.js & PostgreSQL Systems", "Data Structures & Algorithms", "Embedded Systems Foundations"];
export const PROJECT_TEMPLATES = ["Backend API Integration", "React Performance Optimization", "ML Model Evaluation Report", "PostgreSQL Schema Design", "System Design Case Study"];
export const RESEARCH_COLLECTIONS = ["Transformer Architecture Papers", "Distributed Systems Classics", "Modern Frontend Engineering", "Database Engineering Classics"];
