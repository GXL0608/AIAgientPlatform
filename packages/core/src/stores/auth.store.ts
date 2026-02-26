import { createStore } from 'zustand/vanilla';
import type { User } from '@edu/types';

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: User) => void;
  updateUser: (updates: Partial<User>) => void;
  clearAuth: () => void;
}

export const createAuthStore = () =>
  createStore<AuthState>((set) => ({
    token: null,
    user: null,
    isAuthenticated: false,
    setAuth: (token, user) => set({ token, user, isAuthenticated: true }),
    updateUser: (updates) =>
      set((s) => ({ user: s.user ? { ...s.user, ...updates } : null })),
    clearAuth: () => set({ token: null, user: null, isAuthenticated: false }),
  }));
