import i18next, { type i18n, type Resource } from "i18next";
import { setDefaultOptions, type Locale } from "date-fns";
import type { Language } from "lemmy-js-client";
import { en } from "../../../src/shared/translations/en";

const translationModules = import.meta.glob<Record<string, Resource>>(
  "../../../src/shared/translations/*.ts",
);

// Keep this interface-language catalog aligned with I18NextService's catalog.
// Content-language choices still come from the server's all_languages data.
export const supportedLanguages = [
  { code: "ar", name: "العربية" },
  { code: "bg", name: "Български" },
  { code: "ca", name: "Català" },
  { code: "cs", name: "Česky" },
  { code: "da", name: "Dansk" },
  { code: "de", name: "Deutsch" },
  { code: "el", name: "Ελληνικά" },
  { code: "en", name: "English" },
  { code: "eo", name: "Esperanto" },
  { code: "es", name: "Español" },
  { code: "eu", name: "Euskara" },
  { code: "fa", name: "فارسی" },
  { code: "fi", name: "Suomi" },
  { code: "fr", name: "Français" },
  { code: "ga", name: "Gaeilge" },
  { code: "gl", name: "Galego" },
  { code: "hr", name: "Hrvatski" },
  { code: "hu", name: "magyar nyelv" },
  { code: "id", name: "Bahasa Indonesia" },
  { code: "it", name: "Italiano" },
  { code: "ja", name: "日本語" },
  { code: "ko", name: "한국어" },
  { code: "nl", name: "Nederlands" },
  { code: "nn", name: "nynorsk" },
  { code: "oc", name: "Occitan" },
  { code: "pl", name: "Polski" },
  { code: "pt", name: "Português" },
  { code: "pt-BR", name: "Português (Brasil)" },
  { code: "ru", name: "Русский" },
  { code: "sv", name: "Svenska" },
  { code: "vi", name: "Tiếng Việt" },
  { code: "zh-CN", name: "中文 (简体)" },
  { code: "zh-TW", name: "中文 (繁體)" },
] as const;

export function getSiteLanguageName(
  languageCode: string,
  languages: readonly Pick<Language, "code" | "name">[],
) {
  const normalize = (code: string) => code.replaceAll("_", "-").toLowerCase();
  const normalizedCode = normalize(languageCode);
  const language =
    languages.find(item => normalize(item.code) === normalizedCode) ??
    languages.find(
      item =>
        normalize(item.code).split("-")[0] === normalizedCode.split("-")[0],
    );
  return language?.name ?? languageCode;
}

export function getInterfaceLanguageName(languageCode: string) {
  return (
    supportedLanguages.find(language => language.code === languageCode)?.name ??
    languageCode
  );
}

const dateLocaleLoaders: Record<string, () => Promise<unknown>> = {
  ar: () => import("date-fns/locale/ar"),
  bg: () => import("date-fns/locale/bg"),
  ca: () => import("date-fns/locale/ca"),
  cs: () => import("date-fns/locale/cs"),
  da: () => import("date-fns/locale/da"),
  de: () => import("date-fns/locale/de"),
  el: () => import("date-fns/locale/el"),
  en: () => import("date-fns/locale/en-US"),
  eo: () => import("date-fns/locale/eo"),
  es: () => import("date-fns/locale/es"),
  eu: () => import("date-fns/locale/eu"),
  fa: () => import("date-fns/locale/fa-IR"),
  fi: () => import("date-fns/locale/fi"),
  fr: () => import("date-fns/locale/fr"),
  ga: () => import("date-fns/locale/en-US"),
  gl: () => import("date-fns/locale/gl"),
  hr: () => import("date-fns/locale/hr"),
  hu: () => import("date-fns/locale/hu"),
  id: () => import("date-fns/locale/id"),
  it: () => import("date-fns/locale/it"),
  ja: () => import("date-fns/locale/ja"),
  ko: () => import("date-fns/locale/ko"),
  nl: () => import("date-fns/locale/nl"),
  nn: () => import("date-fns/locale/nn"),
  oc: () => import("date-fns/locale/oc"),
  pl: () => import("date-fns/locale/pl"),
  pt: () => import("date-fns/locale/pt"),
  "pt-BR": () => import("date-fns/locale/pt-BR"),
  ru: () => import("date-fns/locale/ru"),
  sv: () => import("date-fns/locale/sv"),
  vi: () => import("date-fns/locale/vi"),
  "zh-CN": () => import("date-fns/locale/zh-CN"),
  "zh-TW": () => import("date-fns/locale/zh-TW"),
};

export async function changeLocalizationLanguage(
  instance: i18n,
  language: string,
) {
  const code =
    language === "zh-CN"
      ? "zh"
      : language === "zh-TW"
        ? "zh_Hant"
        : language === "pt-BR"
          ? "pt_BR"
          : language.replace("-", "_");
  const locale =
    code === "zh_Hant" ? "zh-TW" : code === "pt_BR" ? "pt-BR" : language;
  if (code !== "en") {
    const path = `../../../src/shared/translations/${code}.ts`;
    const load = translationModules[path];
    if (load) {
      const bundle = (await load())[code];
      if (bundle)
        instance.addResourceBundle(locale, "translation", bundle.translation);
    }
  }
  await instance.changeLanguage(locale);
  const dateLocale = (await (
    dateLocaleLoaders[locale] ?? dateLocaleLoaders.en
  )()) as { default: Locale };
  setDefaultOptions({ locale: dateLocale.default });
}

function createInstance() {
  return i18next.createInstance({
    fallbackLng: "en",
    compatibilityJSON: "v3",
    returnEmptyString: false,
    resources: { en },
  });
}

export async function createBootstrapLocalization(): Promise<i18n> {
  const instance = createInstance();
  await instance.init();
  return instance;
}

export async function applyStartupLanguage(
  instance: i18n,
  language: string,
  loadLanguage: (
    instance: i18n,
    language: string,
  ) => Promise<void> = changeLocalizationLanguage,
): Promise<void> {
  try {
    await loadLanguage(instance, language);
  } catch {
    if (instance.language !== "en") {
      await instance.changeLanguage("en").catch(() => undefined);
    }
  }
}

export async function createLocalization(language = "en"): Promise<i18n> {
  const instance = createInstance();
  await instance.init();
  await changeLocalizationLanguage(instance, language);
  return instance;
}
