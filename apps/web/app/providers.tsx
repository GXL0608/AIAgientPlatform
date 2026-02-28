'use client';

import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { useRouter, usePathname } from 'next/navigation';
import { ApiClient, createAuthStore, createSettingsStore, createAgentsStore, createSubscriptionStore, createPlatformStore } from '@edu/core';
import type { UserSettings } from '@edu/types';

// 单例
export const apiClient = new ApiClient('http://localhost:3001');
export const authStore = createAuthStore();
export const settingsStore = createSettingsStore();
export const agentsStore = createAgentsStore();
export const subscriptionStore = createSubscriptionStore();
export const platformStore = createPlatformStore();

// React hooks
export function useAuth() { return useStore(authStore); }
export function useSettings() { return useStore(settingsStore); }
export function useAgents() { return useStore(agentsStore); }
export function useSubscription() { return useStore(subscriptionStore); }
export function usePlatform() { return useStore(platformStore); }

/** 调整 hex 颜色亮度 */
function adjustColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + amount));
  const b = Math.min(255, Math.max(0, (num & 0x0000FF) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function applyTheme(settings: UserSettings) {
  const root = document.documentElement;
  if (settings.theme === 'dark') {
    root.setAttribute('data-theme', 'dark');
  } else if (settings.theme === 'light') {
    root.setAttribute('data-theme', 'light');
  } else {
    root.removeAttribute('data-theme');
  }
  root.setAttribute('data-font-size', settings.fontSize);
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, setAuth } = useAuth();
  const { settings, setSettings } = useSettings();
  const [ready, setReady] = useState(false);

  // 拉取平台配置（无需登录）
  useEffect(() => {
    apiClient.getPlatformConfig()
      .then((data) => {
        if (data) {
          platformStore.getState().setPlatform(data);
          if (data.name) document.title = data.name;
          // 注入品牌色 CSS 变量
          if (data.primaryColor) {
            const root = document.documentElement;
            root.style.setProperty('--primary', data.primaryColor);
            root.style.setProperty('--primary-hover', adjustColor(data.primaryColor, -15));
            root.style.setProperty('--primary-light', data.primaryColor + '14');
          }
        }
      })
      .catch(() => {});
  }, []);

  // 恢复登录态
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    const settingsStr = localStorage.getItem('settings');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        setAuth(token, user);
        apiClient.setToken(token);
        if (settingsStr) {
          const s = JSON.parse(settingsStr);
          setSettings(s);
          applyTheme(s);
        }
      } catch {}
    }
    setReady(true);
  }, []);

  // 路由保护 — 等 ready 后再判断
  useEffect(() => {
    if (!ready) return;
    const token = localStorage.getItem('token');
    if (!token && pathname !== '/login') {
      router.replace('/login');
    }
  }, [pathname, ready]);

  // 应用主题 & 字体
  useEffect(() => {
    applyTheme(settings);
  }, [settings.theme, settings.fontSize]);

  // 语言变化时设置 html lang 属性
  useEffect(() => {
    document.documentElement.setAttribute('lang', settings.language === 'en' ? 'en' : 'zh-CN');
  }, [settings.language]);

  if (!ready) return null;

  return <>{children}</>;
}
