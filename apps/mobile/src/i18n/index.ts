import { localize, type Language, type LocalizedText } from '@cs2/domain';
import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import { useDevice } from '@/lib/device-store';

import en from './en.json';
import ru from './ru.json';

export function resolveLanguage(chosen: Language | null): Language {
  return chosen ?? (getLocales()[0]?.languageCode === 'ru' ? 'ru' : 'en');
}

const i18n = createInstance();
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ru: { translation: ru } },
  lng: resolveLanguage(useDevice.getState().language),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

useDevice.subscribe((state, previous) => {
  if (state.language !== previous.language) void i18n.changeLanguage(resolveLanguage(state.language));
});

/** t() for interface text, l() for text that comes from the database. */
export function useText() {
  const { t, i18n: instance } = useTranslation();
  const language: Language = instance.language === 'ru' ? 'ru' : 'en';
  return { t, language, l: (text: LocalizedText) => localize(text, language) };
}
