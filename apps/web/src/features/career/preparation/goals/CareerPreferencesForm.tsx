"use client";
import { btnPrimary, input, Field } from "../components/career-ui";
import { useState } from "react";
import { goalSchema } from "../validation/career.schema";
import { usePrep } from "../store/preparation-ui.store";
import { useCareerMutations } from "../hooks/useCareer";

export function CareerPreferencesForm({ onDone }: { onDone: () => void }) {
  const { role, planDays, roleOptions, profile } = usePrep();
  const { saveGoalPreferences, live } = useCareerMutations();
  const initialRoleId =
    roleOptions.find((r) => r.title === role)?.id ?? roleOptions[0]?.id ?? "";
  const [form, setForm] = useState({
    roleId: initialRoleId,
    planDays: planDays || 90,
    dailyHours: profile?.weeklyHours ? Math.round((profile.weeklyHours / 7) * 2) / 2 : 3,
  });
  const [err, setErr] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const title = roleOptions.find((r) => r.id === form.roleId)?.title ?? "";
        const r = goalSchema.safeParse({ role: title, planDays: form.planDays, dailyHours: form.dailyHours });
        if (!r.success) { setErr(r.error.issues[0].message); return; }
        saveGoalPreferences(form.roleId, form.planDays, form.dailyHours);
        onDone();
      }}
    >
      <Field label="Target role">
        <select
          className={input} value={form.roleId}
          onChange={(e) => setForm({ ...form, roleId: e.target.value })}
        >
          {roleOptions.map((r) => (
            <option key={r.id} value={r.id}>{r.title}</option>
          ))}
        </select>
      </Field>
      <Field label="Plan length (days)">
        <input
          type="number" className={input} value={form.planDays}
          onChange={(e) => setForm({ ...form, planDays: Number(e.target.value) })}
        />
      </Field>
      <Field label="Daily preparation hours">
        <input
          type="number" step="0.5" className={input} value={form.dailyHours}
          onChange={(e) => setForm({ ...form, dailyHours: Number(e.target.value) })}
        />
      </Field>
      {err && <p className="text-sm text-error">{err}</p>}
      <button className={btnPrimary}>
        Save Career Goal{live ? "" : " (demo)"}
      </button>
    </form>
  );
}
