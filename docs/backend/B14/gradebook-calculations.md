# Gradebook Calculations

Pure implementation: `calculateGradebook` / `cellCounts` in `core.ts` (unit-tested). Endpoints: `GET /cohorts/:cohortId/gradebook`, `GET .../gradebook/students/:studentId`, categories CRUD `.../gradebook/categories`, `GET .../gradebook/export.csv` (permission-gated + audited).

## Definitions (normative)
- A cell **counts** only when `GRADED`/`RELEASED` with points, or `MISSING` past due under `missingGradePolicy: "zero"` (counts as 0).
- `UNGRADED`, `SUBMITTED` (awaiting grading), and `EXCUSED` **never count and are never silently zero**. `EXCUSED` also leaves the denominator.
- **Category percent** = Σ pointsAwarded / Σ maxPoints over counted cells in the category.
- Uncategorized assignments form an implicit category with weight `max(0, 100 − Σ named weights)`; if named weights already reach 100, uncategorized work is reported but does not move the total.
- **Total percent** = weighted mean over categories with ≥1 counted cell, normalized by those categories' total weight — a category with nothing graded yet neither helps nor hurts. `null` when nothing counts (never a fake 0%).
- Rounding: percents to 2 decimals; points stored as given (≤2 decimals).

## Worked intuition
A student graded 18/20 in a 40-weight category, with a 60-weight category untouched, totals 90% (normalized over counted categories), with pending/missing/excused counts reported alongside so the number is never read without context. `GradebookResult` always carries `countedCells`, `excusedCells`, `pendingCells`, `missingCells`.

## Student view
Same math, confidentiality-filtered: only `RELEASED` cells expose points/feedback; unreleased cells show status + `pointsAwarded: null`. Staff views require `institution.grades.read` in scope.
