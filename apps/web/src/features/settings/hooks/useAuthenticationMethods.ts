"use client";
import { useSettingsStore } from "../store/settings-ui.store";
import { resolveAuthenticationMethods } from "../utils/resolveAuthenticationMethods";
import { resolveSecurityRecommendations } from "../utils/resolveSecurityRecommendations";
export function useAuthenticationMethods() {
  const security = useSettingsStore((s) => s.security);
  const connected = useSettingsStore((s) => s.connected);
  const sessions = useSettingsStore((s) => s.sessions);
  return {
    security,
    methods: resolveAuthenticationMethods(security, connected, security.emailVerified),
    recommendations: resolveSecurityRecommendations(security, sessions.length),
  };
}
