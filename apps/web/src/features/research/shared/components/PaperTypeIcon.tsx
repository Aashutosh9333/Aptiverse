import { BookOpen, FileText, FlaskConical, ScrollText } from "lucide-react";
export function PaperTypeIcon({ type, className = "h-5 w-5" }: { type: string; className?: string }) {
  const t = type.toLowerCase();
  const Icon = t.includes("journal") ? BookOpen : t.includes("workshop") ? FlaskConical : t.includes("preprint") ? ScrollText : FileText;
  return <Icon aria-hidden className={`${className} shrink-0 text-primary`} />;
}
