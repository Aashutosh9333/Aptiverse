// Labelled demo preview seed — the ONLY importer of the P37/P38 mock
// files. Used exclusively for guests / signed-out visitors, always
// behind the "Demo preview — sample data, sign in for your institution"
// banner. Authenticated users never see this data: on API failure they
// get an error state instead of a silent sample fallback.
import {
  LEARNING_PATHS, PROJECT_TEMPLATES, RESEARCH_COLLECTIONS,
  SAMPLE_ACTIVITY, SAMPLE_ACTIVITY_FEED, SAMPLE_ANNOUNCEMENTS,
  SAMPLE_ASSESSMENTS, SAMPLE_ATTENTION, SAMPLE_COHORTS, SAMPLE_CURRICULUM,
  SAMPLE_DEPARTMENTS, SAMPLE_EVENTS, SAMPLE_INSTITUTION, SAMPLE_INSTRUCTORS,
  SAMPLE_KPIS, SAMPLE_MEMBERS, SAMPLE_OUTCOMES, SAMPLE_PLACEMENTS,
  SAMPLE_PROJECTS, SAMPLE_REPORTS, SAMPLE_RESEARCH, SAMPLE_REVIEWS,
  SAMPLE_SKILLS, SAMPLE_STUDENTS,
} from "../../institution-workspace/data/institution.mock";
import {
  activity, announcements, assessments, assignments, cohortInfo,
  discussions, distribution, events, phases, projects, research, reviews,
  students, submissions, supportPlans, teachingTeam, techCoverage, teams,
} from "../../cohort-detail/data/cohort.mock";

export const demoInstitution = {
  institution: SAMPLE_INSTITUTION,
  kpis: SAMPLE_KPIS,
  activitySeries: SAMPLE_ACTIVITY,
  outcomes: SAMPLE_OUTCOMES,
  skills: SAMPLE_SKILLS,
  attention: SAMPLE_ATTENTION,
  activityFeed: SAMPLE_ACTIVITY_FEED,
  students: SAMPLE_STUDENTS,
  instructors: SAMPLE_INSTRUCTORS,
  departments: SAMPLE_DEPARTMENTS,
  cohorts: SAMPLE_COHORTS,
  curriculum: SAMPLE_CURRICULUM,
  projects: SAMPLE_PROJECTS,
  assessments: SAMPLE_ASSESSMENTS,
  reviews: SAMPLE_REVIEWS,
  research: SAMPLE_RESEARCH,
  announcements: SAMPLE_ANNOUNCEMENTS,
  events: SAMPLE_EVENTS,
  members: SAMPLE_MEMBERS,
  placements: SAMPLE_PLACEMENTS,
  reports: SAMPLE_REPORTS,
  settings: {
    name: SAMPLE_INSTITUTION.name, city: SAMPLE_INSTITUTION.city,
    academicYear: SAMPLE_INSTITUTION.academicYear, semester: "Semester 2",
    invitePolicy: "Administrator approval", dataRetention: "3 academic years",
    studentVisibility: "Department only", brandColor: "Aptiverse indigo",
  },
};

export const demoCohort = {
  info: cohortInfo,
  phases,
  teachingTeam,
  students,
  assignments,
  submissions,
  teams,
  projects,
  assessments,
  reviews,
  research,
  events,
  announcements,
  supportPlans,
  discussions,
  activity,
  distribution,
  techCoverage,
};

export { LEARNING_PATHS, PROJECT_TEMPLATES, RESEARCH_COLLECTIONS };
