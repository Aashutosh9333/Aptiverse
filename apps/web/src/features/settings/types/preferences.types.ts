export type ThemeChoice = "light" | "dark" | "system";
export interface AppearancePrefs { theme: ThemeChoice; density: "comfortable" | "compact"; sidebar: "expanded" | "collapsed" | "remember"; reduceMotion: boolean }
export interface EditorPrefs { fontSize: number; tabSize: number; wordWrap: boolean; minimap: boolean }
export interface LanguagePrefs { language: string; region: string; dateFormat: string; timeFormat: "12h" | "24h" }
export interface AccessibilityPrefs { fontScale: number; highContrast: boolean; focusHighlight: boolean; screenReaderHints: boolean }
export interface LearningPrefs { dailyGoalMinutes: number; weeklyGoalHours: number; focusPath: string; difficulty: string; reminders: boolean; streakProtection: boolean }
export interface CareerPrefs { openToOpportunities: boolean; roles: string; locations: string; workModes: string[]; salaryVisible: boolean; recruiterDiscovery: boolean }
export type Visibility = "public" | "unlisted" | "members" | "private";
export interface PrivacyPrefs {
  profileVisibility: Visibility; portfolioVisibility: Visibility; emailVisible: boolean;
  locationVisible: boolean; activityVisible: boolean; evidenceDefault: Visibility;
  searchDiscoverable: boolean; recruiterDiscoverable: boolean; allowContact: boolean;
}
export interface ChannelPrefs { inApp: boolean; email: boolean; push: boolean }
export interface NotificationPrefs {
  matrix: Record<string, ChannelPrefs>; digest: "off" | "daily" | "weekly";
  quietEnabled: boolean; quietStart: string; quietEnd: string;
}
export interface MessagingPrefs {
  whoCanMessage: "everyone" | "connections" | "nobody"; readReceipts: boolean;
  typingIndicators: boolean; presence: "everyone" | "connections" | "nobody"; messageRequests: boolean;
  recruiterMessages: "everyone" | "connections" | "nobody";
  groupInvitations: "everyone" | "connections" | "nobody";
  messageNotifications: boolean;
}
