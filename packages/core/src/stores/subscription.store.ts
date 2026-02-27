import { createStore } from 'zustand/vanilla';
import type { AgentPricing, AgentSubscription, SubscriptionBundle, PaymentOrder } from '@edu/types';

export interface SubscriptionState {
  subscriptions: AgentSubscription[];
  bundles: SubscriptionBundle[];
  orders: PaymentOrder[];
  pricingCache: Record<string, AgentPricing>;
  setSubscriptions: (subs: AgentSubscription[]) => void;
  setBundles: (bundles: SubscriptionBundle[]) => void;
  setOrders: (orders: PaymentOrder[]) => void;
  cachePricing: (agentId: string, pricing: AgentPricing) => void;
  addSubscription: (sub: AgentSubscription) => void;
  removeSubscription: (id: string) => void;
}

export const createSubscriptionStore = () =>
  createStore<SubscriptionState>((set) => ({
    subscriptions: [],
    bundles: [],
    orders: [],
    pricingCache: {},
    setSubscriptions: (subscriptions) => set({ subscriptions }),
    setBundles: (bundles) => set({ bundles }),
    setOrders: (orders) => set({ orders }),
    cachePricing: (agentId, pricing) =>
      set((s) => ({ pricingCache: { ...s.pricingCache, [agentId]: pricing } })),
    addSubscription: (sub) =>
      set((s) => ({ subscriptions: [sub, ...s.subscriptions] })),
    removeSubscription: (id) =>
      set((s) => ({ subscriptions: s.subscriptions.filter((x) => x.id !== id) })),
  }));
