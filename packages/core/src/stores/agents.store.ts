import { createStore } from 'zustand/vanilla';
import type { AgentConfig } from '@edu/types';

export interface AgentsState {
  agents: AgentConfig[];
  subscribedIds: Set<string>;
  setAgents: (agents: AgentConfig[]) => void;
  setSubscribedIds: (ids: string[]) => void;
  addSubscription: (id: string) => void;
  removeSubscription: (id: string) => void;
}

export const createAgentsStore = () =>
  createStore<AgentsState>((set) => ({
    agents: [],
    subscribedIds: new Set(),
    setAgents: (agents) => set({ agents }),
    setSubscribedIds: (ids) => set({ subscribedIds: new Set(ids) }),
    addSubscription: (id) =>
      set((s) => ({ subscribedIds: new Set([...s.subscribedIds, id]) })),
    removeSubscription: (id) =>
      set((s) => {
        const next = new Set(s.subscribedIds);
        next.delete(id);
        return { subscribedIds: next };
      }),
  }));
