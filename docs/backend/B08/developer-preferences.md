# B08 Developer Preferences
Editor theme (system/light/dark), font size, tab size 2/4/8, word wrap,
minimap, line numbers, default language, keyboard mode — persisted and
consumed by Monaco surfaces (learning playground, interview coding,
technical example, studio editor) via `lib/editor-preferences.ts` with
safe guest defaults. Changing preferences never alters code content.
