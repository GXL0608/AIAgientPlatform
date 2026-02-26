import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiClient, createAuthStore, createSettingsStore, createAgentsStore } from '@edu/core';
import { useStore } from 'zustand';

export const apiClient = new ApiClient('http://localhost:3001');
export const authStore = createAuthStore();
export const settingsStore = createSettingsStore();
export const agentsStore = createAgentsStore();

export function useAuth() { return useStore(authStore); }
export function useSettings() { return useStore(settingsStore); }
export function useAgents() { return useStore(agentsStore); }

const ReadyContext = createContext(false);
export function useAppReady() { return useContext(ReadyContext); }

export default function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        const userStr = await AsyncStorage.getItem('user');
        const settingsStr = await AsyncStorage.getItem('settings');
        if (token && userStr) {
          const user = JSON.parse(userStr);
          authStore.getState().setAuth(token, user);
          apiClient.setToken(token);
          if (settingsStr) {
            settingsStore.getState().setSettings(JSON.parse(settingsStr));
          }
        }
      } catch {}
      setReady(true);
    })();
  }, []);

  return <ReadyContext.Provider value={ready}>{children}</ReadyContext.Provider>;
}
