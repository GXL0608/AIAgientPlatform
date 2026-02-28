import { createStore } from 'zustand/vanilla';

export interface PlatformConfig {
  name: string;
  logo: string;
  description: string;
  homeGreeting: string;
  homeDesc: string;
  announcement: string;
  paymentMethods: string[];
  loginMethods: string[];
  icp: string;
  contactEmail: string;
  primaryColor: string;
}

const DEFAULT_PLATFORM: PlatformConfig = {
  name: 'AI 教育平台',
  logo: '🎓',
  description: '智能 AI 教师，助力高效学习',
  homeGreeting: '你好',
  homeDesc: '选择一位 AI 老师，开始你的学习之旅',
  announcement: '',
  paymentMethods: ['wechat', 'alipay'],
  loginMethods: ['phone', 'password', 'wechat'],
  icp: '',
  contactEmail: '',
  primaryColor: '',
};

export interface PlatformState {
  platform: PlatformConfig;
  loaded: boolean;
  setPlatform: (config: PlatformConfig) => void;
}

export const createPlatformStore = () =>
  createStore<PlatformState>((set) => ({
    platform: DEFAULT_PLATFORM,
    loaded: false,
    setPlatform: (config) => set({ platform: { ...DEFAULT_PLATFORM, ...config }, loaded: true }),
  }));
