'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, useAgents, agentsStore } from '../../providers';
import { useI18n } from '../../i18n';
import { useDialog } from '../../components/Dialog';

export default function MyAgentsPage() {
  const [loading, setLoading] = useState(true);
  const { agents, subscribedIds } = useAgents();
  const router = useRouter();
  const { t } = useI18n();
  const { confirm } = useDialog();

  // 动态加载学段配置，构建 STAGE_MAP
  const DEFAULT_STAGE_MAP: Record<string, string> = {
    primary: t('stage.primary'), junior_high: t('stage.junior_high'), senior_high: t('stage.senior_high'),
    college: t('stage.college'), abroad: t('stage.abroad'),
  };
  const [STAGE_MAP, setStageMap] = useState(DEFAULT_STAGE_MAP);

  useEffect(() => {
    fetch('http://localhost:3001/api/system-config/stages')
      .then((r) => r.json())
      .then((res) => {
        if (res.code === 0 && res.data?.length) {
          const map: Record<string, string> = {};
          res.data.forEach((s: { label: string; value: string }) => { map[s.value] = s.label; });
          setStageMap(map);
        }
      })
      .catch(() => {});
  }, []);
  const STAGE_COLORS: Record<string, string> = {
    primary: '#10B981', junior_high: '#4F46E5', senior_high: '#F59E0B',
    college: '#8B5CF6', abroad: '#EC4899',
  };

  useEffect(() => {
    Promise.all([
      apiClient.getAgents().then((data) => agentsStore.getState().setAgents(data)),
      apiClient.getSubscribedAgents()
        .then((data) => agentsStore.getState().setSubscribedIds(data.map((a) => a.id)))
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const handleAgentClick = (agent: any) => {
    if (agent.url) {
      if (agent.jumpMethod === 'embedded') {
        router.push(`/agents/embed?url=${encodeURIComponent(agent.url)}&name=${encodeURIComponent(agent.name)}`);
      } else if (agent.jumpMethod === 'redirect') {
        window.location.href = agent.url;
      } else {
        window.open(agent.url, '_blank');
      }
    } else {
      router.push(`/chat/${agent.id}`);
    }
  };

  const handleUnsubscribe = async (agentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await confirm({
      title: t('agents.unsubscribe'),
      message: t('agents.confirmUnsubscribe'),
      confirmText: t('agents.unsubscribe'),
      cancelText: t('common.cancel'),
      type: 'danger',
    });
    if (!ok) return;
    agentsStore.getState().removeSubscription(agentId);
    try {
      await apiClient.unsubscribeAgent(agentId);
    } catch {
      agentsStore.getState().addSubscription(agentId);
    }
  };

  const myAgents = agents.filter((a) => subscribedIds.has(a.id));

  return (
    <div className="agents-container">
      <div className="agents-header">
        <h1 className="agents-title">{t('sidebar.myAgents')}</h1>
        <p className="agents-subtitle">{t('agents.myAgentsDesc')}</p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>{t('common.loading')}</div>
      ) : myAgents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
          <div style={{ fontSize: 'var(--fs-16)', color: 'var(--text-secondary)', marginBottom: 8 }}>{t('agents.noSubscription')}</div>
          <div style={{ fontSize: 'var(--fs-13)', color: 'var(--text-tertiary)', marginBottom: 20 }}>{t('agents.goStoreHint')}</div>
          <button onClick={() => router.push('/agents')} style={{
            background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 8,
            padding: '8px 24px', fontSize: 'var(--fs-14)', cursor: 'pointer',
          }}>{t('agents.goStore')}</button>
        </div>
      ) : (
        <div className="agents-grid">
          {myAgents.map((agent) => {
            const icon = agent.avatar || '🤖';
            const color = STAGE_COLORS[agent.stage] || '#6366F1';
            return (
              <div key={agent.id} className="agent-card" onClick={() => handleAgentClick(agent)} style={{ cursor: 'pointer' }}>
                <div className="agent-card-icon" style={{ background: color }}>{icon}</div>
                <div className="agent-card-info">
                  <div className="agent-card-name">{agent.name}</div>
                  <div className="agent-card-desc">{agent.teachingStyle}</div>
                </div>
                <div className="agent-card-tags">
                  <span className="agent-card-tag">{STAGE_MAP[agent.stage] || agent.stage}</span>
                  <button
                    onClick={(e) => handleUnsubscribe(agent.id, e)}
                    style={{
                      cursor: 'pointer', border: '1px solid var(--border-color)',
                      background: 'var(--bg-card)', color: 'var(--text-secondary)',
                      padding: '2px 10px', borderRadius: 12, fontSize: 12,
                    }}
                  >
                    {t('agents.unsubscribe')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
