export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
export interface ImportRow { name: string; email: string; department: string; error?: string; }
export function parseStudentCsv(raw: string): ImportRow[] {
  return raw.split("\n").map((l) => l.trim()).filter(Boolean)
    .filter((l) => !/^name\s*,/i.test(l))
    .map((line) => {
      const [name = "", email = "", department = ""] = line.split(",").map((p) => p.trim());
      const error = !name ? "Missing name" : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Invalid email" : !department ? "Missing department" : undefined;
      return { name, email, department, error };
    });
}
export function initialsOf(name: string): string { return name.split(" ").map((p) => p[0]).slice(0, 2).join(""); }
export function pct(part: number, total: number): number { return total === 0 ? 0 : Math.round((part / total) * 100); }
