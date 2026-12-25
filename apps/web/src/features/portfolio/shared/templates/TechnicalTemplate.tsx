import type { ReactNode } from "react";
export function TechnicalTemplate({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl font-mono">{children}</div>;
}
