# @aptiverse/ui

Deliberately minimal: framework-free `cn()` class-name joiner plus `focusRingClass`
and `visuallyHiddenClass` constants. The web app owns components and DEVNOTES tokens;
a second design system here would drift. No React, no server code, no dependencies.
`cn` does not resolve conflicting Tailwind utilities (no tailwind-merge). Add a
component only when a second consumer actually needs it.
