export type PreferenceKey =
  | "adultConsent"
  | "video_volume_level"
  | "video_muted"
  | "interfaceLanguage"
  | "theme";

const defaults: Record<PreferenceKey, string> = {
  adultConsent: "",
  video_volume_level: "0",
  video_muted: "true",
  interfaceLanguage: "browser",
  theme: "system",
};

export function getPreference(key: string, fallback?: string): string {
  const defaultValue = defaults[key as PreferenceKey] ?? fallback ?? "";
  if (typeof window === "undefined") return defaultValue;
  return window.localStorage.getItem(key) ?? defaultValue;
}

export function setPreference(key: string, value: string) {
  if (typeof window !== "undefined") window.localStorage.setItem(key, value);
}

export function removePreference(key: string) {
  if (typeof window !== "undefined") window.localStorage.removeItem(key);
}
