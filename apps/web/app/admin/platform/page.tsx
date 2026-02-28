'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, platformStore } from '../../providers';

interface PlatformConfig {
  name: string; logo: string; description: string;
  homeGreeting: string; homeDesc: string; announcement: string;
  paymentMethods: string[]; loginMethods: string[];
  icp: string; contactEmail: string; primaryColor: string;
}

const DEFAULT_CONFIG: PlatformConfig = {
  name: 'AI 教育平台', logo: '🎓', description: '智能 AI 教师，助力高效学习',
  homeGreeting: '你好', homeDesc: '选择一位 AI 老师，开始你的学习之旅',
  announcement: '', paymentMethods: ['wechat', 'alipay'],
  loginMethods: ['phone', 'password'], icp: '', contactEmail: '',
  primaryColor: '',
};

const PAYMENT_OPTIONS = [
  { label: '微信支付', value: 'wechat' },
  { label: '支付宝', value: 'alipay' },
];

const LOGIN_OPTIONS = [
  { label: '手机号登录', value: 'phone' },
  { label: '用户名密码', value: 'password' },
];

/** 调整 hex 颜色亮度 */
function adjustColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + amount));
  const b = Math.min(255, Math.max(0, (num & 0x0000FF) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export default function PlatformPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [config, setConfig] = useState<PlatformConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'admin') { router.replace('/'); return; }
  }, [user]);

  useEffect(() => {
    fetch('http://localhost:3001/api/system-config/platform')
      .then((r) => r.json())
      .then((res) => { if (res.code === 0 && res.data) setConfig({ ...DEFAULT_CONFIG, ...res.data }); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    await fetch('http://localhost:3001/api/system-config/platform', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify({ value: config }),
    });
    // 同步更新前端 platformStore，使 Sidebar/首页/登录页等立即生效
    platformStore.getState().setPlatform(config);
    // 更新页面标题
    if (config.name) document.title = config.name;
    // 更新品牌色 CSS 变量
    const root = document.documentElement;
    if (config.primaryColor) {
      root.style.setProperty('--primary', config.primaryColor);
      root.style.setProperty('--primary-hover', adjustColor(config.primaryColor, -15));
      root.style.setProperty('--primary-light', config.primaryColor + '14');
    } else {
      root.style.removeProperty('--primary');
      root.style.removeProperty('--primary-hover');
      root.style.removeProperty('--primary-light');
    }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggleOption = (field: 'paymentMethods' | 'loginMethods', value: string) => {
    const current = config[field];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    setConfig({ ...config, [field]: next });
  };

  if (user?.role !== 'admin') return null;

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">平台设置</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {saved && <span style={{ fontSize: 13, color: 'var(--primary)' }}>已保存</span>}
          <button className="admin-action-btn" onClick={() => router.push('/admin')}>← 返回</button>
          <button className="admin-add-btn" onClick={handleSave} disabled={saving}>{saving ? '保存中...' : '保存设置'}</button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>加载中...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 640 }}>
          {/* 基本信息 */}
          <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>基本信息</div>
            <div className="admin-modal-field">
              <label>平台名称</label>
              <input value={config.name} onChange={(e) => setConfig({ ...config, name: e.target.value })} />
            </div>
            <div className="admin-modal-field">
              <label>Logo（emoji 或文字）</label>
              <input value={config.logo} onChange={(e) => setConfig({ ...config, logo: e.target.value })} style={{ width: 80, fontSize: 20, textAlign: 'center' }} />
            </div>
            <div className="admin-modal-field">
              <label>平台描述</label>
              <input value={config.description} onChange={(e) => setConfig({ ...config, description: e.target.value })} />
            </div>
            <div className="admin-modal-field">
              <label>ICP 备案号</label>
              <input value={config.icp} onChange={(e) => setConfig({ ...config, icp: e.target.value })} placeholder="京ICP备XXXXXXXX号" />
            </div>
            <div className="admin-modal-field">
              <label>联系邮箱</label>
              <input value={config.contactEmail} onChange={(e) => setConfig({ ...config, contactEmail: e.target.value })} placeholder="admin@example.com" />
            </div>
            <div className="admin-modal-field">
              <label>品牌主色 <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 400 }}>（留空使用默认色 #4F46E5）</span></label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="color" value={config.primaryColor || '#4F46E5'} onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                  style={{ width: 40, height: 32, padding: 0, border: '1px solid var(--border-color)', borderRadius: 6, cursor: 'pointer' }} />
                <input value={config.primaryColor} onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                  placeholder="#4F46E5" style={{ width: 120, fontFamily: 'monospace' }} />
                {config.primaryColor && (
                  <button className="admin-action-btn" onClick={() => setConfig({ ...config, primaryColor: '' })} style={{ fontSize: 12 }}>重置</button>
                )}
              </div>
            </div>
          </div>

          {/* 首页文案 */}
          <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>首页文案</div>
            <div className="admin-modal-field">
              <label>问候语</label>
              <input value={config.homeGreeting} onChange={(e) => setConfig({ ...config, homeGreeting: e.target.value })} placeholder="你好" />
            </div>
            <div className="admin-modal-field">
              <label>描述文案</label>
              <input value={config.homeDesc} onChange={(e) => setConfig({ ...config, homeDesc: e.target.value })} />
            </div>
            <div className="admin-modal-field">
              <label>公告 <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 400 }}>（留空则不显示）</span></label>
              <textarea value={config.announcement} onChange={(e) => setConfig({ ...config, announcement: e.target.value })} rows={2} placeholder="系统公告内容..." />
            </div>
          </div>

          {/* 功能开关 */}
          <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>功能开关</div>
            <div className="admin-modal-field">
              <label>支付方式</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {PAYMENT_OPTIONS.map((opt) => {
                  const on = config.paymentMethods.includes(opt.value);
                  return (
                    <span key={opt.value} onClick={() => toggleOption('paymentMethods', opt.value)} style={{
                      padding: '4px 12px', borderRadius: 14, fontSize: 13, cursor: 'pointer',
                      border: `1px solid ${on ? 'var(--primary)' : 'var(--border-color)'}`,
                      background: on ? 'var(--primary-light, rgba(59,130,246,0.1))' : 'transparent',
                      color: on ? 'var(--primary)' : 'var(--text-secondary)',
                    }}>{opt.label}</span>
                  );
                })}
              </div>
            </div>
            <div className="admin-modal-field">
              <label>登录方式</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {LOGIN_OPTIONS.map((opt) => {
                  const on = config.loginMethods.includes(opt.value);
                  return (
                    <span key={opt.value} onClick={() => toggleOption('loginMethods', opt.value)} style={{
                      padding: '4px 12px', borderRadius: 14, fontSize: 13, cursor: 'pointer',
                      border: `1px solid ${on ? 'var(--primary)' : 'var(--border-color)'}`,
                      background: on ? 'var(--primary-light, rgba(59,130,246,0.1))' : 'transparent',
                      color: on ? 'var(--primary)' : 'var(--text-secondary)',
                    }}>{opt.label}</span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
