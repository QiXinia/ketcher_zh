import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enUS from './locales/en-US.json';
import enGB from './locales/en-GB.json';
import zhCN from './locales/zh-CN.json';
import zhHK from './locales/zh-HK.json';
import zhTW from './locales/zh-TW.json';
import esES from './locales/es-ES.json';
import es419 from './locales/es-419.json';
import frFR from './locales/fr-FR.json';
import deDE from './locales/de-DE.json';
import ruRU from './locales/ru-RU.json';
import ptBR from './locales/pt-BR.json';
import trTR from './locales/tr-TR.json';
import hiIN from './locales/hi-IN.json';
import viVN from './locales/vi-VN.json';
import jaJP from './locales/ja-JP.json';
import itIT from './locales/it-IT.json';
import thTH from './locales/th-TH.json';
import koKR from './locales/ko-KR.json';
import idID from './locales/id-ID.json';
import arSA from './locales/ar-SA.json';

/**
 * Keep this list in sync with `chemwiki-frontend/src/i18n/locales.ts`.
 * ChemWiki writes the host BCP 47 locale into `localStorage['ketcher-language']`;
 * older builds wrote the bare `en` / `zh` codes, which stay as aliases below.
 */
export const KETCHER_SUPPORTED_LANGUAGES = [
  'en-US',
  'en-GB',
  'zh-CN',
  'zh-HK',
  'zh-TW',
  'es-ES',
  'es-419',
  'fr-FR',
  'de-DE',
  'ru-RU',
  'pt-BR',
  'tr-TR',
  'hi-IN',
  'vi-VN',
  'ja-JP',
  'it-IT',
  'th-TH',
  'ko-KR',
  'id-ID',
  'ar-SA',
] as const;

export type KetcherLanguage = (typeof KETCHER_SUPPORTED_LANGUAGES)[number];

const LANGUAGE_ALIASES: Record<string, KetcherLanguage> = {
  en: 'en-US',
  'en-us': 'en-US',
  'en-gb': 'en-GB',
  zh: 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-hk': 'zh-HK',
  'zh-tw': 'zh-TW',
  'zh-hant': 'zh-TW',
  es: 'es-ES',
  'es-es': 'es-ES',
  'es-419': 'es-419',
  fr: 'fr-FR',
  de: 'de-DE',
  ru: 'ru-RU',
  pt: 'pt-BR',
  tr: 'tr-TR',
  hi: 'hi-IN',
  vi: 'vi-VN',
  ja: 'ja-JP',
  it: 'it-IT',
  th: 'th-TH',
  ko: 'ko-KR',
  id: 'id-ID',
  ar: 'ar-SA',
};

/** Normalize a stored/host locale into one of the 20 shipped catalogs. */
export const normalizeKetcherLanguage = (
  value?: string | null,
  fallback: KetcherLanguage = 'zh-CN',
): KetcherLanguage => {
  if (!value) return fallback;

  const raw = String(value).trim().replace(/_/g, '-').toLowerCase();
  if (!raw) return fallback;

  const canonical = KETCHER_SUPPORTED_LANGUAGES.find(
    (code) => code.toLowerCase() === raw,
  );
  if (canonical) return canonical;

  if (LANGUAGE_ALIASES[raw]) return LANGUAGE_ALIASES[raw];

  const base = raw.split('-')[0];
  return LANGUAGE_ALIASES[base] || fallback;
};

const readSavedLanguage = (): string | null => {
  try {
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem('ketcher-language')
      : null;
  } catch {
    return null;
  }
};

const savedLanguage = normalizeKetcherLanguage(readSavedLanguage());

i18n.use(initReactI18next).init({
  resources: {
    'en-US': { translation: enUS },
    'en-GB': { translation: enGB },
    'zh-CN': { translation: zhCN },
    'zh-HK': { translation: zhHK },
    'zh-TW': { translation: zhTW },
    'es-ES': { translation: esES },
    'es-419': { translation: es419 },
    'fr-FR': { translation: frFR },
    'de-DE': { translation: deDE },
    'ru-RU': { translation: ruRU },
    'pt-BR': { translation: ptBR },
    'tr-TR': { translation: trTR },
    'hi-IN': { translation: hiIN },
    'vi-VN': { translation: viVN },
    'ja-JP': { translation: jaJP },
    'it-IT': { translation: itIT },
    'th-TH': { translation: thTH },
    'ko-KR': { translation: koKR },
    'id-ID': { translation: idID },
    'ar-SA': { translation: arSA },
    // Legacy aliases kept for old embedding pages that still pass `en` / `zh`.
    en: { translation: enUS },
    zh: { translation: zhCN },
  },
  lng: savedLanguage,
  fallbackLng: 'en-US',
  supportedLngs: [...KETCHER_SUPPORTED_LANGUAGES, 'en', 'zh'],
  nonExplicitSupportedLngs: false,
  load: 'currentOnly',
  interpolation: {
    escapeValue: false,
  },
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = savedLanguage;
  document.documentElement.dir = i18n.dir(savedLanguage);
}

// The host writes `ketcher-language` before creating the iframe, but a locale
// switch may also arrive through localStorage alone (another tab, or a host
// build that does not post `locale:change`). Follow that channel too so the
// in-frame kernel never drifts from the ChemWiki language setting.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== 'ketcher-language') return;
    const language = normalizeKetcherLanguage(event.newValue, 'en-US');
    if (language === i18n.resolvedLanguage || language === i18n.language) return;
    void i18n.changeLanguage(language).catch(() => undefined);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = i18n.dir(language);
    }
  });
}

export default i18n;
