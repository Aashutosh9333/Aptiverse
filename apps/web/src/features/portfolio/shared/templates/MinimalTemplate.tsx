import type { ReactNode } from "react";
export function MinimalTemplate({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-3xl">{children}</div>;
}
