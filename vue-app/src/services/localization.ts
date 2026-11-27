import i18next, { type i18n, type Resource } from "i18next";
import { setDefaultOptions, type Locale } from "date-fns";
import type { Language } from "lemmy-js-client";
import { en } from "../../../src/shared/translations/en";

const translationModules = import.meta.glob<Record<string, Resource>>(
  "../../../src/shared/translations/*.ts",
);

export const supportedLanguages = Object.keys(translationModules)
  .map(path => path.split("/").at(-1)?.replace(/\.ts$/, ""))
  .filter((language): language is string =>
    Boolean(language && language !== "i18next.d"),
  )
  .map(language =>
    language === "zh_Hant"
      ? "zh-TW"
      : language === "pt_BR"
        ? "pt-BR"
        : language.replace("_", "-"),
  )
  .sort((left, right) => left.localeCompare(right));

export function getSiteLanguageName(
  languageCode: string,
  languages: readonly Pick<Language, "code" | "name">[],
) {
  const normalize = (code: string) => code.replaceAll("_", "-").toLowerCase();
  const normalizedCode = normalize(languageCode);
  const language =
    languages.find(item => normalize(item.code) === normalizedCode) ??
    languages.find(
      item => normalize(item.code).split("-")[0] === normalizedCode.split("-")[0],
    );
  return language?.name ?? languageCode;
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
    language === "zh-TW"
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

export async function createLocalization(language = "en"): Promise<i18n> {
  const instance = i18next.createInstance({
    fallbackLng: "en",
    compatibilityJSON: "v3",
    returnEmptyString: false,
    resources: { en },
  });
  await instance.init();
  await changeLocalizationLanguage(instance, language);
  return instance;
}
