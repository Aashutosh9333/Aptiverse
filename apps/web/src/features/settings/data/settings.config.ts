import type { NavGroup } from "../types/settings.types";

// Static UI configuration only (navigation, category labels, timezone
// choices). All account data comes from the B08 settings API.
export const NAV_GROUPS: NavGroup[] = [
  { label: "Account", items: [
    { id: "account", label: "Account & Profile" }, { id: "password", label: "Password & Authentication" },
    { id: "sessions", label: "Sessions & Devices" }, { id: "activity", label: "Security Activity" } ] },
  { label: "Preferences", items: [
    { id: "appearance", label: "Appearance" }, { id: "language", label: "Language & Accessibility" },
    { id: "learning", label: "Learning Preferences" }, { id: "career", label: "Career Preferences" } ] },
  { label: "Privacy & Communication", items: [
    { id: "privacy", label: "Privacy & Visibility" }, { id: "notifications", label: "Notifications" },
    { id: "messaging", label: "Messaging Preferences" }, { id: "blocked", label: "Blocked Users" } ] },
  { label: "Connections", items: [
    { id: "connected", label: "Connected Accounts" }, { id: "integrations", label: "Authorized Integrations" },
    { id: "organizations", label: "Organizations & Workspaces" } ] },
  { label: "Data & Account", items: [
    { id: "data", label: "Data & Export" }, { id: "management", label: "Account Management" } ] },
];
export const NOTIFICATION_CATEGORIES = [
  { id: "learning", label: "Learning reminders", detail: "Daily goal, streak and lesson updates" },
  { id: "reviews", label: "Engineering reviews", detail: "Feedback, decisions and evidence issued" },
  { id: "career", label: "Career & hiring", detail: "Application updates, interviews and offers" },
  { id: "messages", label: "Messages", detail: "New conversations and replies" },
  { id: "community", label: "Community", detail: "Mentions and thread activity" },
  { id: "product", label: "Product updates", detail: "New features and platform news" },
  { id: "security", label: "Security (essential)", detail: "Sign-in and account security notices — always on" },
];
export const TIMEZONES = [
  "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London",
  "Europe/Berlin", "America/New_York", "America/Chicago",
  "America/Los_Angeles", "Australia/Sydney", "UTC",
];
