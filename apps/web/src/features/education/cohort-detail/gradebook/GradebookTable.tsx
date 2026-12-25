"use client";
// Gradebook matrix. Demo preview keeps the sample matrix; live mode
// renders the server gradebook (assignments x students) with draft vs
// released state per cell. Editing a draft saves via PUT grade;
// editing a released grade requires a revision reason (store action).
// The table scrolls horizontally inside its container on small screens.
import { EmptyState, StatusBadge, TableWrap, tdCls, thCls } from "../components/cohort-ui";
import { GradeCell } from "./GradeCell";
import { useCohortStudents } from "../hooks/useCohortStudents";
import { useCohortAssessments } from "../hooks/useCohortAssessments";
import { useGradebook } from "../hooks/useGradebook";
import { useCohortStore } from "../store/cohort-ui.store";
import { letterGrade } from "../utils/cohort-utils";

export function GradebookTable() {
  const mode = useCohortStore((s) => s.mode);
  const students = useCohortStudents().slice(0, 8);
  const assessments = useCohortAssessments().filter((a) => a.status === "Closed");
  const { grades, setGrade, gradebook } = useGradebook();

  if (mode === "live") {
    if (gradebook.assignments.length === 0 || gradebook.rows.length === 0) {
      return <EmptyState title="No grades yet" detail="Grades appear here once assignments have submissions. Draft grades stay private until released." />;
    }
    return (
      <div className="overflow-x-auto" tabIndex={0} aria-label="Gradebook table, scrollable">
        <TableWrap>
          <thead><tr><th className={thCls}>Student</th>
            {gradebook.assignments.map((a) => <th key={a.id} className={thCls}>{a.title}</th>)}
            <th className={thCls}>Overall</th></tr></thead>
          <tbody>
            {gradebook.rows.map((row) => {
              const scores = gradebook.assignments
                .map((a) => row.cells[a.id]?.score)
                .filter((v): v is number => v !== undefined);
              const avg = scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : null;
              return (
                <tr key={row.studentId}>
                  <td className={`${tdCls} font-medium`}>{row.name}</td>
                  {gradebook.assignments.map((a) => {
                    const cell = row.cells[a.id];
                    return (
                      <td key={a.id} className={tdCls}>
                        {cell?.score !== undefined ? (
                          <span className="flex items-center gap-1.5">
                            <GradeCell value={cell.score} onSave={(v) => setGrade(`${row.studentId}:${a.id}`, row.name, a.title, v)} />
                            <StatusBadge status={cell.status === "released" ? "Released" : "Draft"} />
                          </span>
                        ) : cell?.submissionId ? (
                          <GradeCell value={0} onSave={(v) => setGrade(`${row.studentId}:${a.id}`, row.name, a.title, v)} />
                        ) : <span className="text-muted">—</span>}
                      </td>
                    );
                  })}
                  <td className={`${tdCls} font-semibold`}>{avg === null ? "—" : `${avg} · ${letterGrade(avg)}`}</td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      </div>
    );
  }

  const base = (si: number, ai: number) => 62 + ((si * 7 + ai * 11) % 36);
  return (
    <div className="overflow-x-auto" tabIndex={0} aria-label="Gradebook table, scrollable">
      <TableWrap>
        <thead><tr><th className={thCls}>Student</th>{assessments.map((a) => <th key={a.id} className={thCls}>{a.title}</th>)}<th className={thCls}>Overall</th></tr></thead>
        <tbody>{students.map((s, si) => {
          const vals = assessments.map((a, ai) => grades[`${s.id}:${a.id}`] ?? base(si, ai));
          const avg = vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length) : 0;
          return (
            <tr key={s.id}><td className={`${tdCls} font-medium`}>{s.name}</td>
              {assessments.map((a, ai) => (
                <td key={a.id} className={tdCls}><GradeCell value={vals[ai]} onSave={(v) => setGrade(`${s.id}:${a.id}`, s.name, a.title, v)} /></td>
              ))}
              <td className={`${tdCls} font-semibold`}>{avg} · {letterGrade(avg)}</td></tr>
          );
        })}</tbody>
      </TableWrap>
    </div>
  );
}
