'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '../../providers';
import { useI18n } from '../../i18n';
import { useDialog } from '../../components/Dialog';
import type { AgentSubscription } from '@edu/types';

export default function SubscriptionsPage() {
  const [subs, setSubs] = useState<AgentSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { t } = useI18n();
  const { confirm } = useDialog();

  useEffect(() => {
    apiClient.getMySubscriptions().then(setSubs).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const statusLabel = (s: string) => {
    const map: Record<string, string> = { active: t('sub.active'), trial: t('sub.trial'), expired: t('sub.expired'), cancelled: t('sub.cancelled') };
    return map[s] || s;
  };
  const statusColor = (s: string) => {
    const map: Record<string, string> = { active: '#10B981', trial: '#F59E0B', expired: '#9CA3AF', cancelled: '#EF4444' };
    return map[s] || '#6B7280';
  };
  const cycleLabel = (c: string) => {
    const map: Record<string, string> = { monthly: t('sub.monthly'), quarterly: t('sub.quarterly'), yearly: t('sub.yearly') };
    return map[c] || c;
  };

  const handleCancelAutoRenew = async (sub: AgentSubscription) => {
    const ok = await confirm({
      title: t('sub.cancelAutoRenew'),
      message: t('sub.confirmCancel'),
      confirmText: t('sub.cancelAutoRenew'),
      cancelText: t('common.cancel'),
      type: 'danger',
    });
    if (!ok) return;
    await apiClient.cancelAutoRenew(sub.id).catch(() => {});
    setSubs((prev) => prev.map((s) => s.id === sub.id ? { ...s, autoRenew: false } : s));
  };

  const handleCancelSub = async (sub: AgentSubscription) => {
    const ok = await confirm({
      title: t('sub.cancelSub'),
      message: t('sub.confirmUnsubscribe'),
      confirmText: t('sub.cancelSub'),
      cancelText: t('common.cancel'),
      type: 'danger',
    });
    if (!ok) return;
    await apiClient.cancelSubscription(sub.id).catch(() => {});
    setSubs((prev) => prev.filter((s) => s.id !== sub.id));
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={() => router.back()} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 'var(--fs-18)', color: 'var(--text-primary)' }}>←</button>
        <h1 style={{ fontSize: 'var(--fs-22)', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{t('sub.title')}</h1>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>{t('common.loading')}</div>
      ) : subs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: 'var(--fs-48)', marginBottom: 16 }}>📭</div>
          <div style={{ fontSize: 'var(--fs-16)', color: 'var(--text-secondary)', marginBottom: 8 }}>{t('sub.noSubs')}</div>
          <div style={{ fontSize: 'var(--fs-13)', color: 'var(--text-tertiary)', marginBottom: 20 }}>{t('sub.noSubsHint')}</div>
          <button onClick={() => router.push('/agents')} style={{
            background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 8,
            padding: '8px 24px', fontSize: 'var(--fs-14)', cursor: 'pointer',
          }}>{t('sub.goAgents')}</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {subs.map((sub) => (
            <div key={sub.id} style={{
              background: 'var(--bg-card)', borderRadius: 12, padding: 16,
              border: '1px solid var(--border-color)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 'var(--fs-20)' }}>{sub.agentAvatar || '🤖'}</span>
                  <span style={{ fontSize: 'var(--fs-16)', fontWeight: 600, color: 'var(--text-primary)' }}>{sub.agentName}</span>
                </div>
                <span style={{
                  fontSize: 'var(--fs-12)', padding: '2px 10px', borderRadius: 10,
                  background: statusColor(sub.status) + '20', color: statusColor(sub.status),
                }}>{statusLabel(sub.status)}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 24px', fontSize: 'var(--fs-13)', color: 'var(--text-secondary)' }}>
                <span>{t('sub.billingCycle')}: {cycleLabel(sub.billingCycle)}</span>
                <span>{t('sub.endDate')}: {sub.endDate ? new Date(sub.endDate).toLocaleDateString() : '-'}</span>
                <span>{t('sub.autoRenew')}: {sub.autoRenew ? t('sub.autoRenewOn') : t('sub.autoRenewOff')}</span>
              </div>
              {(sub.status === 'active' || sub.status === 'trial') && (
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  {sub.autoRenew && (
                    <button onClick={() => handleCancelAutoRenew(sub)} style={{
                      background: 'var(--bg-hover)', color: 'var(--text-secondary)', border: 'none',
                      borderRadius: 6, padding: '4px 12px', fontSize: 'var(--fs-12)', cursor: 'pointer',
                    }}>{t('sub.cancelAutoRenew')}</button>
                  )}
                  <button onClick={() => handleCancelSub(sub)} style={{
                    background: 'none', color: '#EF4444', border: '1px solid #EF4444',
                    borderRadius: 6, padding: '4px 12px', fontSize: 'var(--fs-12)', cursor: 'pointer',
                  }}>{t('sub.cancelSub')}</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
