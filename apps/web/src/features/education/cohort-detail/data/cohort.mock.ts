import type {Announcement,Assessment,Assignment,CohortEvent,CohortInfo,DiscussionPost,Phase,Project,ResearchAssignment,ReviewItem,Student,Submission,SupportPlan,TeachingMember,Team} from "../types/cohort.types";
export const cohortInfo:CohortInfo={id:"coh-2026-001",code:"COH-2026-001",name:"Full-Stack Engineering — CSE 2027",department:"Computer Science & Engineering",semester:2,academicYear:"2026–2027",start:"August 31, 2026",end:"February 14, 2027",capacity:70,enrolled:64,currentWeek:17,durationWeeks:24,learningPath:"Full-Stack PERN Developer",status:"Active"};
export const phases:Phase[]=[
{weeks:"Weeks 1–2",title:"Web Development Foundations",state:"Completed phase",progress:100,modules:["HTML & CSS","Git & GitHub","Web fundamentals"]},
{weeks:"Weeks 3–6",title:"JavaScript Mastery",state:"Completed phase",progress:100,modules:["Language core","Async JavaScript","DOM & fetch"]},
{weeks:"Weeks 7–8",title:"TypeScript Mastery",state:"Completed phase",progress:100,modules:["Types & generics","TS with Node"]},
{weeks:"Weeks 9–12",title:"React Development",state:"Completed phase",progress:100,modules:["Components & hooks","Routing & data","Testing UI"]},
{weeks:"Weeks 13–16",title:"Node.js & Express.js",state:"Completed phase",progress:100,modules:["REST APIs","Auth & validation","File uploads"]},
{weeks:"Weeks 17–18",title:"PostgreSQL & Prisma",state:"Current phase",progress:46,modules:["Schema design","Prisma relations","Transactions & migrations"]},
{weeks:"Weeks 19–22",title:"Full-Stack Engineering Project",state:"Upcoming",progress:0,modules:["Capstone build","Reviews","Demo day prep"]},
{weeks:"Weeks 23–24",title:"Testing, Deployment & System Design",state:"Upcoming",progress:0,modules:["CI/CD","Deployment","System design basics"]}];
const names=["Aarav Patil","Sneha Deshmukh","Rohan Jadhav","Priya Nair","Karan Mehta","Anjali Verma","Vikram Rao","Meera Joshi","Arjun Singh","Kavya Reddy","Nikhil Pawar","Sara Thomas","Aditya Kulkarni","Ishita Bose","Rahul Sharma","Divya Menon"];
export const students:Student[]=names.map((name,i)=>({id:`stu-${i+1}`,name,email:`${name.toLowerCase().replace(/[^a-z]+/g,".")}@student.apex.example`,roll:`CSE27-${String(i+1).padStart(3,"0")}`,progress:[92,88,76,84,64,95,58,81,73,90,47,86,79,68,83,77][i],assignments:[11,10,9,10,8,12,7,10,9,11,5,10,9,8,10,9][i],projects:[3,3,2,3,2,4,1,3,2,3,1,3,2,2,3,2][i],evidence:[4,3,2,3,1,5,1,3,2,4,0,3,2,2,3,2][i],attendance:[94,91,88,90,82,96,76,89,85,93,71,90,87,84,89,86][i],status:i===10?"At risk":i===6?"At risk":"Active",lastActive:i%3===0?"Today":i%3===1?"Yesterday":"2 days ago",team:`Team ${String.fromCharCode(65+(i%6))}`}));
export const assignments:Assignment[]=[
{id:"asg-1",title:"Prisma Schema Design — Library System",type:"Coding",due:"Dec 28, 2026",status:"Published",submitted:41,total:64,points:100,phase:"PostgreSQL & Prisma",instructions:"Model members, books, loans and fines with relations, indexes and a migration. Submit repo + ER diagram."},
{id:"asg-2",title:"Transactions & Concurrency Lab",type:"Lab",due:"Jan 4, 2027",status:"Published",submitted:18,total:64,points:50,phase:"PostgreSQL & Prisma",instructions:"Implement a safe seat-booking transaction and explain isolation choices."},
{id:"asg-3",title:"Express API Capstone Checkpoint",type:"Project checkpoint",due:"Dec 20, 2026",status:"Closed",submitted:62,total:64,points:100,phase:"Node.js & Express.js",instructions:"Checkpoint review of the cohort API project."},
{id:"asg-4",title:"Full-Stack Project Proposal",type:"Proposal",due:"Jan 11, 2027",status:"Scheduled",submitted:0,total:64,points:25,phase:"Full-Stack Engineering Project",instructions:"Problem, scope, schema sketch and milestone plan."},
{id:"asg-5",title:"React Performance Audit",type:"Report",due:"Dec 13, 2026",status:"Closed",submitted:60,total:64,points:50,phase:"React Development",instructions:"Profile and fix three rendering bottlenecks."}];
export const submissions:Submission[]=[
{id:"sub-1",assignmentId:"asg-1",student:"Aarav Patil",submittedAt:"Dec 23, 2026",status:"Submitted",repo:"github.com/example/library-schema"},
{id:"sub-2",assignmentId:"asg-1",student:"Sneha Deshmukh",submittedAt:"Dec 23, 2026",status:"Graded",grade:92,feedback:"Clean relations; add a partial index for active loans.",repo:"github.com/example/prisma-library"},
{id:"sub-3",assignmentId:"asg-1",student:"Nikhil Pawar",submittedAt:"Dec 24, 2026",status:"Late",repo:"github.com/example/library-db"},
{id:"sub-4",assignmentId:"asg-2",student:"Priya Nair",submittedAt:"Dec 24, 2026",status:"Submitted",repo:"github.com/example/tx-lab"}];
export const projects:Project[]=[
{id:"prj-1",title:"Campus Placement Portal",kind:"Team project",instances:6,submitted:4,due:"Jan 25, 2027",status:"In progress"},
{id:"prj-2",title:"Hostel Mess Management API",kind:"Team project",instances:5,submitted:5,due:"Jan 18, 2027",status:"In review"},
{id:"prj-3",title:"Personal Finance Tracker",kind:"Individual",instances:17,submitted:11,due:"Jan 8, 2027",status:"In progress"}];
export const teams:Team[]=[
{id:"team-a",name:"Team A",project:"Campus Placement Portal",members:["Aarav Patil","Sneha Deshmukh","Rohan Jadhav","Priya Nair"],milestone:"Auth + job listings",progress:72,mentor:"Prof. Rahul Mehta"},
{id:"team-b",name:"Team B",project:"Hostel Mess Management API",members:["Karan Mehta","Anjali Verma","Vikram Rao"],milestone:"Billing module",progress:64,mentor:"Dr. Priya Sharma"},
{id:"team-c",name:"Team C",project:"Campus Placement Portal",members:["Meera Joshi","Arjun Singh","Kavya Reddy","Nikhil Pawar"],milestone:"Application pipeline",progress:58,mentor:"Prof. Neha Kulkarni"}];
export const assessments:Assessment[]=[
{id:"asm-1",title:"PostgreSQL Fundamentals Quiz",kind:"Quiz",date:"Dec 22, 2026",status:"Closed",attempts:61,average:78,maxScore:50,questions:25},
{id:"asm-2",title:"Prisma Relations Practical",kind:"Practical",date:"Dec 29, 2026",status:"Open",attempts:23,average:0,maxScore:100,questions:6},
{id:"asm-3",title:"Semester 2 Mid-term — Full-Stack",kind:"Exam",date:"Jan 15, 2027",status:"Scheduled",attempts:0,average:0,maxScore:100,questions:40},
{id:"asm-4",title:"React Hooks Assessment",kind:"Quiz",date:"Dec 6, 2026",status:"Closed",attempts:63,average:84,maxScore:50,questions:30}];
export const reviews:ReviewItem[]=[
{id:"rev-1",student:"Aarav Patil",project:"Placement Portal — Auth module",reviewer:"Prof. Rahul Mehta",status:"Pending",submitted:"Dec 23, 2026",evidence:"EVD-2026-301"},
{id:"rev-2",student:"Anjali Verma",project:"Mess API — Billing",reviewer:"Dr. Priya Sharma",status:"In review",submitted:"Dec 22, 2026",evidence:"EVD-2026-298"},
{id:"rev-3",student:"Kavya Reddy",project:"Finance Tracker — Reports",reviewer:"Prof. Neha Kulkarni",status:"Accepted",submitted:"Dec 18, 2026",evidence:"EVD-2026-290"},
{id:"rev-4",student:"Nikhil Pawar",project:"Library Schema",reviewer:"Prof. Rahul Mehta",status:"Changes requested",submitted:"Dec 20, 2026",evidence:"EVD-2026-295"}];
export const research:ResearchAssignment[]=[
{id:"res-1",paper:"Attention Is All You Need",venue:"NeurIPS 2017",due:"Jan 6, 2027",reflections:28,total:64,status:"Open"},
{id:"res-2",paper:"MapReduce: Simplified Data Processing",venue:"OSDI 2004",due:"Dec 16, 2026",reflections:57,total:64,status:"Closed"},
{id:"res-3",paper:"Dynamo: Amazon's Highly Available Key-value Store",venue:"SOSP 2007",due:"Jan 13, 2027",reflections:9,total:64,status:"Open"}];
export const events:CohortEvent[]=[
{id:"evt-1",title:"Prisma Schema Design due",date:"Dec 28, 2026",kind:"Assignment",detail:"41 of 64 submitted"},
{id:"evt-2",title:"Guest session: Production PostgreSQL",date:"Jan 2, 2027",kind:"Session",detail:"Industry speaker, Lab 3"},
{id:"evt-3",title:"Semester 2 Mid-term",date:"Jan 15, 2027",kind:"Exam",detail:"Full-Stack, 100 marks"},
{id:"evt-4",title:"Capstone demo day",date:"Feb 10, 2027",kind:"Milestone",detail:"Team presentations"}];
export const announcements:Announcement[]=[
{id:"ann-1",title:"Engineering Project Review Week",body:"Dec 28, 2026 – Jan 3, 2027 · All engineering cohorts. Book review slots with your mentor.",status:"Published",date:"Dec 24, 2026",audience:"All cohort students"},
{id:"ann-2",title:"Research Paper Reading Challenge",body:"Jan 5–20, 2027 · Submit one reflection per week.",status:"Scheduled",date:"Jan 5, 2027",audience:"All cohort students"}];
export const supportPlans:SupportPlan[]=[{id:"sup-1",studentId:"stu-11",goal:"Recover PostgreSQL phase progress to 65% by Jan 10",actions:"Weekly mentor check-in, paired lab sessions, deadline plan for asg-1.",mentor:"Prof. Rahul Mehta",reviewDate:"Jan 10, 2027",followUps:[{date:"Dec 22, 2026",note:"Agreed catch-up plan; schema assignment started."}]}];
export const discussions:DiscussionPost[]=[
{id:"dis-1",author:"Priya Nair",title:"Prisma migrate vs db push for team projects?",body:"When should our team switch from db push to migrations?",replies:14,tag:"PostgreSQL",time:"2h ago"},
{id:"dis-2",author:"Arjun Singh",title:"Connection pooling in serverless deployments",body:"Sharing notes from the PgBouncer docs and our lab results.",replies:8,tag:"Deployment",time:"Yesterday"}];
export const teachingTeam:TeachingMember[]=[
{name:"Prof. Rahul Mehta",role:"Lead Instructor",load:"32 students · 4 reviews pending"},
{name:"Dr. Priya Sharma",role:"Instructor",load:"32 students · 2 reviews pending"},
{name:"Prof. Neha Kulkarni",role:"Teaching Assistant",load:"Labs · 2 reviews pending"}];
export const activity=[{week:"Week 14",active:52,done:38},{week:"Week 15",active:56,done:44},{week:"Week 16",active:58,done:49},{week:"Week 17",active:58,done:41}];
export const distribution=[{band:"Below 50%",count:4},{band:"50–74%",count:18},{band:"75–89%",count:29},{band:"90–100%",count:13}];
export const techCoverage=[{tech:"JavaScript",coverage:94,evidence:58},{tech:"React",coverage:89,evidence:51},{tech:"Node.js / Express",coverage:82,evidence:44},{tech:"TypeScript",coverage:78,evidence:39},{tech:"PostgreSQL",coverage:61,evidence:22},{tech:"Testing",coverage:44,evidence:12}];
