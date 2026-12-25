import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { Chip } from '@/ui/controls';

/** One tap to the other language, labelled in the language it switches to. */
export function LanguageSwitch() {
  const { language } = useText();
  const setLanguage = useDevice((s) => s.setLanguage);
  return language === 'ru' ? (
    <Chip label="English" selected={false} onPress={() => setLanguage('en')} />
  ) : (
    <Chip label="Русский" selected={false} onPress={() => setLanguage('ru')} />
  );
}
