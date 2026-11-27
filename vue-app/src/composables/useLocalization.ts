import { computed, inject, ref, type ComputedRef, type Ref } from "vue";
import type { i18n } from "i18next";

export function useLocalization() {
  const localization = inject<i18n>("i18n");
  if (!localization)
    throw new Error("The localization service was not provided.");
  const instance = localization;
  let languageState = languageStates.get(instance);
  if (!languageState) {
    languageState = ref(instance.language);
    instance.on("languageChanged", value => {
      languageState!.value = value;
    });
    languageStates.set(instance, languageState);
  }
  const language = computed(() => languageState!.value);
  function t(key: string, options?: Record<string, unknown>) {
    language.value;
    return instance.t(key, options);
  }
  function formatDateTime(
    value?: string,
    options: Intl.DateTimeFormatOptions = {
      dateStyle: "medium",
      timeStyle: "short",
    },
  ) {
    if (!value) return "";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return value;
    return new Intl.DateTimeFormat(language.value, options).format(date);
  }
  return { localization: instance, language, t, formatDateTime };
}

export function useLocalizedValue(key: string): ComputedRef<string> {
  const { t } = useLocalization();
  return computed(() => t(key));
}

const languageStates = new WeakMap<i18n, Ref<string>>();
