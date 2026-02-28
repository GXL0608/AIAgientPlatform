'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, useAuth, useAgents, usePlatform, agentsStore } from './providers';
import { useI18n } from './i18n';

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const { agents, subscribedIds } = useAgents();
  const { t } = useI18n();
  const { platform } = usePlatform();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiClient.getAgents().then((data) => agentsStore.getState().setAgents(data)),
      apiClient.getSubscribedAgents()
        .then((data) => agentsStore.getState().setSubscribedIds(data.map((a) => a.id)))
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const subscribedAgents = agents.filter((a) => subscribedIds.has(a.id));
  const totalAgents = agents.length;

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

  return (
    <div className="home-container">
      <div className="home-center">
        <div className="home-logo">{platform.logo || '🎓'}</div>
        <h1 className="home-greeting">{platform.homeGreeting || t('home.hello')}{user?.nickname ? `，${user.nickname}` : ''}</h1>
        <p className="home-desc">{platform.homeDesc || t('home.desc')}</p>

        {/* 公告 */}
        {platform.announcement && (
          <div className="home-announcement">
            <span className="home-announcement-icon">📢</span>
            <span>{platform.announcement}</span>
          </div>
        )}

        {/* 统计卡片 */}
        <div className="home-stats">
          <div className="home-stat-card">
            <div className="home-stat-number">{totalAgents}</div>
            <div className="home-stat-label">{t('home.availableAgents')}</div>
          </div>
          <div className="home-stat-card">
            <div className="home-stat-number">{subscribedAgents.length}</div>
            <div className="home-stat-label">{t('home.subscribed')}</div>
          </div>
        </div>

        {/* 快捷入口 */}
        <div className="home-shortcuts">
          <div className="home-shortcut-card" onClick={() => router.push('/agents')}>
            <span className="home-shortcut-icon">🤖</span>
            <div>
              <div className="shortcut-title">{t('home.agentCenter')}</div>
              <div className="shortcut-text">{t('home.agentCenterDesc')}</div>
            </div>
          </div>
          <div className="home-shortcut-card" onClick={() => router.push('/settings')}>
            <span className="home-shortcut-icon">⚙️</span>
            <div>
              <div className="shortcut-title">{t('home.personalSettings')}</div>
              <div className="shortcut-text">{t('home.personalSettingsDesc')}</div>
            </div>
          </div>
        </div>

        {/* 已订阅的智能体快速访问 */}
        {!loading && subscribedAgents.length > 0 && (
          <div className="home-subscribed">
            <div className="home-subscribed-title">{t('home.myAgents')}</div>
            <div className="home-subscribed-grid">
              {subscribedAgents.slice(0, 6).map((a) => (
                <div key={a.id} className="home-agent-chip" onClick={() => handleAgentClick(a)}>
                  <span>{a.avatar || '🤖'}</span>
                  <span>{a.name}</span>
                </div>
              ))}
              {subscribedAgents.length > 6 && (
                <div className="home-agent-chip" onClick={() => router.push('/agents')}
                  style={{ color: 'var(--primary)' }}>
                  <span>...</span><span>{t('common.viewAll')}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
