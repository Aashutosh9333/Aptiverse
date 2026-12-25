/**
 * @aptiverse/ui — deliberately minimal.
 *
 * The web app owns its components and DEVNOTES design tokens; inventing a
 * second design system here would drift from them. This package therefore
 * holds only framework-free class-name utilities that any frontend can share.
 * No React import, no server code, no dependencies. Add a component here
 * only when a second consumer actually needs it.
 */

export type ClassValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ClassValue[]
  | Record<string, boolean | null | undefined>;

/**
 * Join conditional class names (clsx-compatible subset, zero dependencies).
 * NOTE: unlike tailwind-merge, `cn` does not resolve conflicting Tailwind
 * utilities — later classes do not automatically win. Order classes so the
 * intended one is the only one of its kind.
 *
 * @example cn("btn", isActive && "btn-active", { hidden: !open })
 */
export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];
  const visit = (value: ClassValue): void => {
    if (!value) return;
    if (typeof value === "string" || typeof value === "number") {
      out.push(String(value));
    } else if (Array.isArray(value)) {
      for (const item of value) visit(item);
    } else {
      for (const [key, enabled] of Object.entries(value)) {
        if (enabled) out.push(key);
      }
    }
  };
  for (const input of inputs) visit(input);
  return out.join(" ");
}

/**
 * Keyboard focus ring for interactive elements. Uses the current text colour
 * ring so it inherits each surface's DEVNOTES token colour; pair with a
 * rounded-* class matching the element.
 */
export const focusRingClass =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2";

/**
 * Visually hidden but available to screen readers (Tailwind `sr-only`).
 * Use for icon-only button labels and skip-link text.
 */
export const visuallyHiddenClass = "sr-only";
