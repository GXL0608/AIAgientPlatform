import { createStore } from 'zustand/vanilla';
import type { UserSettings } from '@edu/types';

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  language: 'zh-CN',
  fontSize: 'medium',
  searchEnabled: true,
  memoryEnabled: true,
  contentRecommendation: true,
  notificationEnabled: true,
  studyReminder: true,
  reminderTime: '20:00',
  autoPlayAudio: false,
};

export interface SettingsState {
  settings: UserSettings;
  setSettings: (settings: UserSettings) => void;
  updateSetting: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
}

export const createSettingsStore = () =>
  createStore<SettingsState>((set) => ({
    settings: DEFAULT_SETTINGS,
    setSettings: (settings) => set({ settings }),
    updateSetting: (key, value) =>
      set((s) => ({ settings: { ...s.settings, [key]: value } })),
  }));
