// Compatibility entry point. The app factory lives in app.ts and the
// listening process in server.ts (`pnpm dev` / `pnpm start` use server).
// Importing this module does NOT start a server.
export { createApp } from "./app.js";
