export type Language = 'en' | 'ru';

/** Localised database text. A database constraint guarantees at least one language. */
export type LocalizedText = { en?: string; ru?: string };

export function localize(text: LocalizedText, language: Language): string {
  return text[language]?.trim() || text.en?.trim() || text.ru?.trim() || '';
}
