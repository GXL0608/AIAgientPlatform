'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSettings, useAuth, apiClient, authStore, settingsStore } from '../providers';
import { useI18n } from '../i18n';
import type { UserSettings } from '@edu/types';

export default function SettingsPage() {
  const router = useRouter();
  const { settings } = useSettings();
  const { user } = useAuth();
  const { t } = useI18n();
  const [editingNickname, setEditingNickname] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [saving, setSaving] = useState(false);

  const [saveError, setSaveError] = useState('');

  const persistSetting = (key: keyof UserSettings, value: any) => {
    setSaveError('');
    settingsStore.getState().updateSetting(key, value);
    const updated = { ...settingsStore.getState().settings };
    localStorage.setItem('settings', JSON.stringify(updated));
    apiClient.updateSettings({ [key]: value }).catch((err) => {
      setSaveError('设置保存失败，请重试');
      setTimeout(() => setSaveError(''), 3000);
    });
  };

  const handleSelect = (key: keyof UserSettings, value: string) => {
    persistSetting(key, value);
  };

  const handleSaveNickname = async () => {
    if (!nickname.trim() || nickname === user?.nickname) {
      setEditingNickname(false);
      return;
    }
    setSaving(true);
    try {
      const updated = await apiClient.updateProfile({ nickname: nickname.trim() });
      authStore.getState().setAuth(localStorage.getItem('token') || '', updated);
      localStorage.setItem('user', JSON.stringify(updated));
    } catch {}
    setSaving(false);
    setEditingNickname(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('settings');
    apiClient.clearToken();
    authStore.getState().clearAuth();
    router.replace('/login');
  };

  const SETTING_SECTIONS: { title: string; items: { key: keyof UserSettings; label: string; desc?: string; type: 'select'; options: { label: string; value: string }[] }[] }[] = [
    {
      title: t('settings.appearance'),
      items: [
        { key: 'theme', label: t('settings.theme'), desc: t('settings.themeDesc'), type: 'select', options: [
          { label: t('settings.followSystem'), value: 'system' }, { label: t('settings.light'), value: 'light' }, { label: t('settings.dark'), value: 'dark' },
        ]},
        { key: 'fontSize', label: t('settings.fontSize'), desc: t('settings.fontSizeDesc'), type: 'select', options: [
          { label: t('settings.fontSmall'), value: 'small' }, { label: t('settings.fontMedium'), value: 'medium' }, { label: t('settings.fontLarge'), value: 'large' },
        ]},
        { key: 'language', label: t('settings.language'), desc: t('settings.languageDesc'), type: 'select', options: [
          { label: '简体中文', value: 'zh-CN' }, { label: 'English', value: 'en' },
        ]},
      ],
    },
  ];

  return (
    <div className="settings-container">
      <div className="settings-header">
        <h1 className="settings-title">{t('settings.title')}</h1>
      </div>
      <div className="settings-body">
        {saveError && (
          <div style={{ color: '#EF4444', fontSize: 13, textAlign: 'center', padding: '8px 0' }}>{saveError}</div>
        )}
        {/* 个人信息 */}
        <div className="settings-section">
          <div className="settings-section-title">{t('settings.personalInfo')}</div>
          <div className="settings-section-card">
            <div className="settings-item bordered">
              <div className="settings-item-info">
                <div className="settings-item-label">{t('settings.nickname')}</div>
              </div>
              <div className="settings-item-control">
                {editingNickname ? (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input className="settings-select" value={nickname}
                      onChange={(e) => setNickname(e.target.value)} maxLength={20}
                      style={{ width: 120 }} autoFocus />
                    <button onClick={handleSaveNickname} disabled={saving}
                      style={{ padding: '4px 12px', borderRadius: 8, border: 'none',
                        background: 'var(--primary)', color: '#fff', fontSize: 12, cursor: 'pointer' }}>
                      {saving ? '...' : t('common.save')}
                    </button>
                    <button onClick={() => { setEditingNickname(false); setNickname(user?.nickname || ''); }}
                      style={{ padding: '4px 12px', borderRadius: 8, border: '1px solid var(--border)',
                        background: 'transparent', color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer' }}>
                      {t('common.cancel')}
                    </button>
                  </div>
                ) : (
                  <span style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}
                    onClick={() => { setNickname(user?.nickname || ''); setEditingNickname(true); }}>
                    {user?.nickname || t('common.notSet')} ✎
                  </span>
                )}
              </div>
            </div>
            <div className="settings-item bordered">
              <div className="settings-item-info">
                <div className="settings-item-label">{t('settings.account')}</div>
              </div>
              <div className="settings-item-control">
                <span style={{ color: 'var(--text-tertiary)' }}>{user?.username || user?.phone || '-'}</span>
              </div>
            </div>
            <div className="settings-item">
              <div className="settings-item-info">
                <div className="settings-item-label">{t('settings.role')}</div>
              </div>
              <div className="settings-item-control">
                <span style={{ color: 'var(--text-tertiary)' }}>{user?.role === 'admin' ? t('common.admin') : t('common.regularUser')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 外观设置 */}
        {SETTING_SECTIONS.map((section) => (
          <div key={section.title} className="settings-section">
            <div className="settings-section-title">{section.title}</div>
            <div className="settings-section-card">
              {section.items.map((item, i) => (
                <div key={item.key} className={`settings-item ${i < section.items.length - 1 ? 'bordered' : ''}`}>
                  <div className="settings-item-info">
                    <div className="settings-item-label">{item.label}</div>
                    {item.desc && <div className="settings-item-desc">{item.desc}</div>}
                  </div>
                  <div className="settings-item-control">
                    <select className="settings-select"
                      value={settings[item.key] as string}
                      onChange={(e) => handleSelect(item.key, e.target.value)}>
                      {item.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* 关于 */}
        <div className="settings-section">
          <div className="settings-section-title">{t('settings.about')}</div>
          <div className="settings-section-card">
            <div className="settings-item bordered">
              <div className="settings-item-info">
                <div className="settings-item-label">{t('settings.version')}</div>
              </div>
              <div className="settings-item-control">
                <span style={{ color: 'var(--text-tertiary)' }}>0.1.0</span>
              </div>
            </div>
            <div className="settings-item">
              <div className="settings-item-info">
                <div className="settings-item-label">{t('settings.platform')}</div>
                <div className="settings-item-desc">{t('settings.platformDesc')}</div>
              </div>
            </div>
          </div>
        </div>

        {/* 订阅与订单 */}
        <div className="settings-section">
          <div className="settings-section-title">{t('sub.title')}</div>
          <div className="settings-section-card">
            <div className="settings-item bordered" style={{ cursor: 'pointer' }} onClick={() => router.push('/settings/subscriptions')}>
              <div className="settings-item-info">
                <div className="settings-item-label">{t('sub.title')}</div>
              </div>
              <div className="settings-item-control">
                <span style={{ color: 'var(--text-tertiary)' }}>→</span>
              </div>
            </div>
            <div className="settings-item" style={{ cursor: 'pointer' }} onClick={() => router.push('/settings/orders')}>
              <div className="settings-item-info">
                <div className="settings-item-label">{t('sub.orders')}</div>
              </div>
              <div className="settings-item-control">
                <span style={{ color: 'var(--text-tertiary)' }}>→</span>
              </div>
            </div>
          </div>
        </div>

        <button className="settings-logout-btn" onClick={handleLogout}>{t('common.logout')}</button>
      </div>
    </div>
  );
}
