# APTIVERSE — P40 INTERVIEW PRACTICE

## Purpose
Interview simulation/evaluation layer: AI mock, coding (Monaco, isolated execution), system design, behavioral, voice, project/resume/job-specific, peer interviews, analytics. P39 prepares, P40 simulates. Practice ratings are not certifications or hiring predictions.

## Route
`/practice/[sessionId]` (overview + session)

## Resources
- Design image: `../designs/P40-screen.png`
- System design SVG: `../svg/P40-p40.svg`

## Database entities (proposed)
interview_templates, interview_configurations, interview_sessions, interview_participants, interview_rounds, interview_session_questions, interview_answers, interview_followups, interview_session_events, interview_feedback_reports, interview_rubric_versions, interview_evaluation_criteria, interview_criterion_ratings, interview_recommendations, interview_invitations, interview_recordings, interview_transcripts, interview_architecture_drafts, interview_diagram_versions, code_submissions, code_execution_jobs, code_execution_results. Reuse P39/learning/practice models.

## API (base /api/v1/interviews)
GET overview/templates/sessions/analytics; POST configurations, sessions + start/pause/resume/answers/followups/code-submissions/complete/cancel/feedback/schedule/invitations; GET sessions/:id, executions/:id, feedback; PUT design; PATCH schedule; POST invitations accept/decline; POST recommendations apply. Question bank/bookmarks/revision reuse P39 practice APIs. Code execution isolated, never in API process. Recording/transcript optional + authorized only.

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
