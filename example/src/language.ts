import { i18n, normalizeKetcherLanguage } from 'ketcher-react';

const LANGUAGE_STORAGE_KEY = 'ketcher-language';
const LANGUAGE_MESSAGE_EVENT = 'locale:change';

type LocaleMessage = {
  eventType?: unknown;
  data?: unknown;
};

type LocalePayload = {
  language?: unknown;
};

let initialized = false;

const persistLanguage = (language: string) => {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Optional preference; blocked storage must not break the editor.
  }
};

export const applyKetcherLanguage = async (
  value: string,
  { persist = true }: { persist?: boolean } = {},
): Promise<string> => {
  const language = normalizeKetcherLanguage(value, 'en-US');

  await i18n.changeLanguage(language);

  if (typeof document !== 'undefined') {
    document.documentElement.lang = language;
    document.documentElement.dir = i18n.dir(language);
  }
  if (persist) persistLanguage(language);

  return language;
};

/** Subscribe to the host `locale:change` postMessage channel. */
export const subscribeToKetcherLanguageMessages = () => {
  const handleLocaleMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;

    const message = event.data as LocaleMessage;
    if (!message || message.eventType !== LANGUAGE_MESSAGE_EVENT) return;

    const language = (message.data as LocalePayload | undefined)?.language;
    if (typeof language !== 'string') return;

    applyKetcherLanguage(language).catch(() => undefined);
  };

  window.addEventListener('message', handleLocaleMessage);

  return () => window.removeEventListener('message', handleLocaleMessage);
};

/**
 * Keep the document language in sync. The Ketcher App root subscribes to
 * `languageChanged` itself and re-renders the same tree, preserving the canvas.
 */
export const initializeKetcherLanguage = () => {
  if (initialized) return;
  initialized = true;

  const syncDocumentLanguage = (language: string) => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = i18n.dir(language);
    }
  };

  syncDocumentLanguage(i18n.resolvedLanguage || i18n.language || 'en-US');

  i18n.on('languageChanged', (language) => {
    syncDocumentLanguage(language);
  });
};
