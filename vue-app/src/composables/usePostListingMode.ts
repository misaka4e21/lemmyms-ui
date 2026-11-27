import { computed, ref } from "vue";
import { getPreference, setPreference } from "../services/preferences";

export type PostListingMode = "list" | "card" | "small_card";

const mode = ref<PostListingMode>(readMode());

function readMode(): PostListingMode {
  const saved = getPreference("postListingMode", "list");
  return saved === "card" || saved === "small_card" ? saved : "list";
}

export function usePostListingMode() {
  function setMode(value: string) {
    if (value !== "list" && value !== "card" && value !== "small_card") return;
    mode.value = value;
    setPreference("postListingMode", value);
  }

  return { mode: computed(() => mode.value), setMode };
}
