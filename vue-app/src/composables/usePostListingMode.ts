import { computed, ref } from "vue";
import { effectiveUserPreferences } from "../services/session";
import { setPreference } from "../services/preferences";

export type PostListingMode = "list" | "card" | "small_card";

const modeOverride = ref<PostListingMode | undefined>(readModeOverride());

function isPostListingMode(
  value: string | undefined,
): value is PostListingMode {
  return value === "list" || value === "card" || value === "small_card";
}

function readModeOverride(): PostListingMode | undefined {
  if (typeof window === "undefined") return undefined;
  const saved = window.localStorage.getItem("postListingMode") ?? undefined;
  return isPostListingMode(saved) ? saved : undefined;
}

export function usePostListingMode() {
  const mode = computed<PostListingMode>(() => {
    if (modeOverride.value) return modeOverride.value;
    const saved = effectiveUserPreferences.value.post_listing_mode;
    return isPostListingMode(saved) ? saved : "list";
  });

  function setMode(value: string) {
    if (!isPostListingMode(value)) return;
    modeOverride.value = value;
    setPreference("postListingMode", value);
  }

  return { mode, setMode };
}
