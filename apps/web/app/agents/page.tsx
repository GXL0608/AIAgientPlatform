'use client';

import { useState, useEffect } from 'react';
import { apiClient, useAgents, agentsStore } from '../providers';
import { useI18n } from '../i18n';
import PricingModal from '../components/PricingModal';
import type { AgentPricing } from '@edu/types';

export default function AgentStorePage() {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [pricingModal, setPricingModal] = useState<AgentPricing | null>(null);
  const { agents, subscribedIds } = useAgents();
  const { t } = useI18n();

  // 动态加载学段配置
  const DEFAULT_STAGES = [
    { value: 'primary', label: t('stage.primary') },
    { value: 'junior_high', label: t('stage.junior_high') },
    { value: 'senior_high', label: t('stage.senior_high') },
    { value: 'college', label: t('stage.college') },
    { value: 'abroad', label: t('stage.abroad') },
  ];
  const [dynamicStages, setDynamicStages] = useState(DEFAULT_STAGES);

  useEffect(() => {
    fetch('http://localhost:3001/api/system-config/stages')
      .then((r) => r.json())
      .then((res) => {
        if (res.code === 0 && res.data?.length) setDynamicStages(res.data);
      })
      .catch(() => {});
  }, []);

  const STAGES = [{ value: 'all', label: t('agents.allStages') }, ...dynamicStages];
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
    // Check pricing
    try {
      const pricing = await apiClient.getAgentPricing(agentId);
      if (pricing && pricing.pricingType === 'paid') {
        setPricingModal(pricing);
        return;
      }
    } catch {}
    // Free agent — subscribe directly
    agentsStore.getState().addSubscription(agentId);
    try {
      await apiClient.subscribeAgent(agentId);
    } catch {
      agentsStore.getState().removeSubscription(agentId);
    }
  };

  const filtered = agents.filter((a) => {
    if (subscribedIds.has(a.id)) return false;
    if (stageFilter !== 'all' && a.stage !== stageFilter) return false;
    if (search && !a.name.includes(search) && !a.teachingStyle.includes(search)) return false;
    return true;
  });

  const renderCard = (agent: any) => {
    const icon = agent.avatar || '🤖';
    const color = STAGE_COLORS[agent.stage] || '#6366F1';
    const stageLabel = STAGES.find((s) => s.value === agent.stage)?.label || agent.stage;
    return (
      <div key={agent.id} className="agent-card agent-card-locked">
        <div className="agent-card-icon" style={{ background: color }}>{icon}</div>
        <div className="agent-card-info">
          <div className="agent-card-name">{agent.name}</div>
          <div className="agent-card-desc">{agent.teachingStyle}</div>
        </div>
        <div className="agent-card-tags">
          <span className="agent-card-tag">{stageLabel}</span>
          <button
            onClick={(e) => handleSubscribe(agent.id, e)}
            style={{
              cursor: 'pointer', border: 'none',
              background: 'var(--primary)', color: '#fff',
              padding: '2px 10px', borderRadius: 12, fontSize: 12,
            }}
          >
            {t('agents.subscribe')}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="agents-container">
      <div className="agents-header">
        <h1 className="agents-title">{t('sidebar.agentStore')}</h1>
        <p className="agents-subtitle">{t('agents.storeSubtitle')}</p>
      </div>

      {/* Search + Stage filter */}
      <div className="agents-search-bar">
        <span className="agents-search-icon">🔍</span>
        <input className="agents-search-input" placeholder={t('agents.search')} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {STAGES.map((s) => (
          <button key={s.value} onClick={() => setStageFilter(s.value)} style={{
            padding: '4px 14px', borderRadius: 16, fontSize: 'var(--fs-12)', cursor: 'pointer',
            border: stageFilter === s.value ? '1px solid var(--primary)' : '1px solid var(--border-color)',
            background: stageFilter === s.value ? 'var(--primary)' : 'var(--bg-card)',
            color: stageFilter === s.value ? '#fff' : 'var(--text-secondary)',
          }}>{s.label}</button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>{t('common.loading')}</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)', fontSize: 'var(--fs-14)' }}>
          {search || stageFilter !== 'all' ? t('agents.noResults') : t('agents.allSubscribed')}
        </div>
      ) : (
        <div className="agents-grid">
          {filtered.map(renderCard)}
        </div>
      )}

      {pricingModal && (
        <PricingModal
          pricing={pricingModal}
          onClose={() => setPricingModal(null)}
          onSuccess={() => {
            agentsStore.getState().addSubscription(pricingModal.agentId);
            setPricingModal(null);
          }}
        />
      )}
    </div>
  );
}
