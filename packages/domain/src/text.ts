export type Language = 'en' | 'ru';

/** Localised database text. English is guaranteed by a database constraint. */
export type LocalizedText = { en: string } & Partial<Record<string, string>>;

export function localize(text: LocalizedText, language: Language): string {
  return text[language]?.trim() || text.en;
}
