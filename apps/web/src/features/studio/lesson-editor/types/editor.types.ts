export type EditorTab = "content"|"markdown"|"exercises"|"resources"|"preview";
export type InspectorTab = "settings"|"outline"|"review"|"ai";
export type DialogKind = "media"|"mermaid"|"ai-generator"|"delete-block"|"submit"|"publish"|"unsaved"|"conflict"|null;
export type DrawerKind = "exercise"|"versions"|null;
export type SaveState = "saved"|"saving"|"dirty"|"failed"|"conflict"|"offline";
export type PreviewViewport = "desktop"|"tablet"|"mobile";
