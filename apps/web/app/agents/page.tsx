'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, useAgents, agentsStore } from '../providers';
import { useI18n } from '../i18n';

export default function AgentsPage() {
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [subscribedOpen, setSubscribedOpen] = useState(true);
  const [allOpen, setAllOpen] = useState(true);
  const { agents, subscribedIds } = useAgents();
  const router = useRouter();
  const { t } = useI18n();

  const STAGE_MAP: Record<string, string> = {
    primary: t('stage.primary'), junior_high: t('stage.junior_high'), senior_high: t('stage.senior_high'),
    college: t('stage.college'), abroad: t('stage.abroad'),
  };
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

  const handleSubscribe = async (agentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const isSubbed = subscribedIds.has(agentId);
    if (isSubbed) {
      agentsStore.getState().removeSubscription(agentId);
      await apiClient.unsubscribeAgent(agentId).catch(() => {});
    } else {
      agentsStore.getState().addSubscription(agentId);
      await apiClient.subscribeAgent(agentId).catch(() => {});
    }
  };

  const handleAgentClick = (agent: any) => {
    if (!subscribedIds.has(agent.id)) return;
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

  const filtered = agents.filter((a) =>
    !search || a.name.includes(search) || a.teachingStyle.includes(search),
  );
  const subscribedAgents = filtered.filter((a) => subscribedIds.has(a.id));
  const otherAgents = filtered.filter((a) => !subscribedIds.has(a.id));

  const renderCard = (agent: any) => {
    const icon = agent.avatar || '🤖';
    const color = STAGE_COLORS[agent.stage] || '#6366F1';
    const isSubbed = subscribedIds.has(agent.id);
    return (
      <div key={agent.id}
        className={`agent-card ${!isSubbed ? 'agent-card-locked' : ''}`}
        onClick={() => handleAgentClick(agent)}>
        <div className="agent-card-icon" style={{ background: color }}>{icon}</div>
        <div className="agent-card-info">
          <div className="agent-card-name">{agent.name}</div>
          <div className="agent-card-desc">{agent.teachingStyle}</div>
          {!isSubbed && <div className="agent-card-lock-hint">{t('agents.unsubscribeAfter')}</div>}
        </div>
        <div className="agent-card-tags">
          <span className="agent-card-tag">{STAGE_MAP[agent.stage] || agent.stage}</span>
          <button
            className={`agent-card-tag ${isSubbed ? 'subscribed' : 'subscribe'}`}
            onClick={(e) => handleSubscribe(agent.id, e)}
            style={{
              cursor: 'pointer', border: 'none',
              background: isSubbed ? 'var(--bg-hover)' : 'var(--primary)',
              color: isSubbed ? 'var(--text-secondary)' : '#fff',
              padding: '2px 10px', borderRadius: 12, fontSize: 12,
            }}
          >
            {isSubbed ? t('agents.subscribed') : t('agents.subscribe')}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="agents-container">
      <div className="agents-header">
        <h1 className="agents-title">{t('agents.title')}</h1>
        <p className="agents-subtitle">{t('agents.subtitle')}</p>
      </div>
      <div className="agents-search-bar">
        <span className="agents-search-icon">🔍</span>
        <input className="agents-search-input" placeholder={t('agents.search')} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>{t('common.loading')}</div>
      ) : (
        <>
          {/* 已订阅 */}
          <div className="agents-section">
            <div className="agents-section-header" onClick={() => setSubscribedOpen(!subscribedOpen)}>
              <span className="agents-section-title-text">{t('agents.subscribed')} ({subscribedAgents.length})</span>
              <span className="agents-section-arrow">{subscribedOpen ? '▼' : '▶'}</span>
            </div>
            {subscribedOpen && (
              <div className="agents-grid">
                {subscribedAgents.length === 0 ? (
                  <div style={{ padding: '16px 0', color: 'var(--text-tertiary)', fontSize: 13 }}>{t('agents.noSubscription')}</div>
                ) : subscribedAgents.map(renderCard)}
              </div>
            )}
          </div>
          {/* 全部智能体 */}
          <div className="agents-section">
            <div className="agents-section-header" onClick={() => setAllOpen(!allOpen)}>
              <span className="agents-section-title-text">{t('agents.allAgents')} ({otherAgents.length})</span>
              <span className="agents-section-arrow">{allOpen ? '▼' : '▶'}</span>
            </div>
            {allOpen && (
              <div className="agents-grid">
                {otherAgents.length === 0 ? (
                  <div style={{ padding: '16px 0', color: 'var(--text-tertiary)', fontSize: 13 }}>{t('agents.allSubscribed')}</div>
                ) : otherAgents.map(renderCard)}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
