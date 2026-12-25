"use client";
import { ChevronUp } from "lucide-react";
import type {
  SearchCategories,
  SearchFilters as Filters,
} from "../types/search.types";

const KIND_OPTIONS = [
  "Learning Paths",
  "Lessons",
  "Resources",
  "Contributions",
  "My Notes",
];
const DATE_OPTIONS = ["Any time", "Past week", "Past month", "Past year"];
const PERSONAL_OPTIONS = ["Saved items", "Enrolled courses", "My workspace"];

interface Props {
  filters: Filters;
  onToggle: (
    key: "kinds" | "levels" | "techs" | "sources" | "personal",
    value: string,
  ) => void;
  onDate: (d: string) => void;
  onReset: () => void;
  categories?: SearchCategories;
  signedIn: boolean;
}

function Group({
  title,
  options,
  selected,
  onToggle,
  disabled,
}: {
  title: string;
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
  disabled?: boolean;
}) {
  if (options.length === 0) return null;
  return (
    <div className="border-t border-border py-4 first:border-t-0">
      <h3 className="mb-2 flex items-center justify-between text-sm font-bold">
        {title}
        <ChevronUp size={15} className="text-muted" />
      </h3>
      <div className="space-y-2">
        {options.map((o) => (
          <label
            key={o}
            className={`flex items-center gap-2 text-sm text-muted ${disabled ? "opacity-50" : "cursor-pointer"}`}
          >
            <input
              type="checkbox"
              disabled={disabled}
              checked={selected.includes(o)}
              onChange={() => onToggle(o)}
              className="h-4 w-4 accent-primary-filled"
            />
            {o}
          </label>
        ))}
      </div>
    </div>
  );
}

export function SearchFilters({
  filters,
  onToggle,
  onDate,
  onReset,
  categories,
  signedIn,
}: Props) {
  return (
    <aside className="rounded-2xl border border-border bg-surface p-5" aria-label="Search filters">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold">Filters</h2>
        <button onClick={onReset} className="text-sm font-semibold text-primary">Reset All</button>
      </div>
      <Group title="Content type" options={KIND_OPTIONS} selected={filters.kinds} onToggle={(v) => onToggle("kinds", v)} />
      <Group title="Difficulty" options={categories?.levels ?? []} selected={filters.levels} onToggle={(v) => onToggle("levels", v)} />
      <Group title="Technologies" options={(categories?.techs ?? []).slice(0, 12)} selected={filters.techs} onToggle={(v) => onToggle("techs", v)} />
      <Group title="Content source" options={categories?.sources ?? []} selected={filters.sources} onToggle={(v) => onToggle("sources", v)} />
      <div className="border-t border-border py-4">
        <h3 className="mb-2 flex items-center justify-between text-sm font-bold">
          Date updated
          <ChevronUp size={15} className="text-muted" />
        </h3>
        <div className="space-y-2">
          {DATE_OPTIONS.map((o) => (
            <label key={o} className="flex cursor-pointer items-center gap-2 text-sm text-muted">
              <input
                type="radio"
                name="search-date"
                checked={filters.date === o}
                onChange={() => onDate(o)}
                className="h-4 w-4 accent-primary-filled"
              />
              {o}
            </label>
          ))}
        </div>
      </div>
      <Group
        title="Personal filters"
        options={PERSONAL_OPTIONS}
        selected={filters.personal}
        onToggle={(v) => onToggle("personal", v)}
        disabled={!signedIn}
      />
      {!signedIn ? (
        <p className="text-xs text-muted">Sign in to use personal filters and search your notes.</p>
      ) : null}
    </aside>
  );
}
