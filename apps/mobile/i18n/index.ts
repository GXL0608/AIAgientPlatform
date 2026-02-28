import { useStore } from 'zustand';
import { settingsStore } from '../app/providers';
import { translations, type MobileTranslationKey } from './translations';

type Lang = keyof typeof translations;

export function useI18n() {
  const settings = useStore(settingsStore);
  const lang = (settings.settings.language || 'zh-CN') as Lang;
  const dict = translations[lang] || translations['zh-CN'];

  function t(key: MobileTranslationKey, params?: Record<string, string | number>): string {
    let text: string = dict[key] || translations['zh-CN'][key] || key;
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        text = text.replace(`{${k}}`, String(v));
      });
    }
    return text;
  }

  return { t, lang };
}

export type { MobileTranslationKey };
