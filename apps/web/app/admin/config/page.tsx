'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../providers';

interface OptionItem {
  label: string;
  value: string;
}

type ConfigData = Record<string, OptionItem[] | string[]>;

const CONFIG_KEYS: { key: string; title: string; type: 'options' | 'icons' }[] = [
  { key: 'stages', title: '学段', type: 'options' },
  { key: 'subjects', title: '学科', type: 'options' },
  { key: 'exams', title: '考试目标', type: 'options' },
  { key: 'capabilities', title: '能力标签', type: 'options' },
  { key: 'icons', title: '图标', type: 'icons' },
];

export default function ConfigPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [configs, setConfigs] = useState<ConfigData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newIcon, setNewIcon] = useState('');

  useEffect(() => {
    if (user && user.role !== 'admin') { router.replace('/'); return; }
  }, [user]);

  const loadConfigs = () => {
    setLoading(true);
    const headers: any = { Authorization: `Bearer ${localStorage.getItem('token')}` };
    fetch('http://localhost:3001/api/system-config', { headers })
      .then((r) => r.json())
      .then((res) => { if (res.code === 0) setConfigs(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadConfigs(); }, []);

  const saveConfig = async (key: string, value: any) => {
    setSaving(key);
    const headers: any = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    };
    await fetch(`http://localhost:3001/api/system-config/${key}`, {
      method: 'PUT', headers, body: JSON.stringify({ value }),
    });
    setSaving(null);
  };

  const addOption = async (key: string) => {
    if (!newLabel.trim() || !newValue.trim()) return;
    const current = (configs[key] || []) as OptionItem[];
    if (current.some((o) => o.value === newValue.trim())) return;
    const updated = [...current, { label: newLabel.trim(), value: newValue.trim() }];
    setConfigs({ ...configs, [key]: updated });
    await saveConfig(key, updated);
    setNewLabel('');
    setNewValue('');
  };

  const removeOption = async (key: string, value: string) => {
    const current = (configs[key] || []) as OptionItem[];
    const updated = current.filter((o) => o.value !== value);
    setConfigs({ ...configs, [key]: updated });
    await saveConfig(key, updated);
  };

  const addIcon = async () => {
    if (!newIcon.trim()) return;
    const current = (configs.icons || []) as string[];
    if (current.includes(newIcon.trim())) return;
    const updated = [...current, newIcon.trim()];
    setConfigs({ ...configs, icons: updated });
    await saveConfig('icons', updated);
    setNewIcon('');
  };

  const removeIcon = async (icon: string) => {
    const current = (configs.icons || []) as string[];
    const updated = current.filter((i) => i !== icon);
    setConfigs({ ...configs, icons: updated });
    await saveConfig('icons', updated);
  };

  if (user?.role !== 'admin') return null;

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">选项配置</h1>
        <button className="admin-action-btn" onClick={() => router.push('/admin')}>← 返回智能体管理</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>加载中...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {CONFIG_KEYS.map(({ key, title, type }) => (
            <div key={key} style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{title}</div>
                {saving === key && <span style={{ fontSize: 12, color: 'var(--primary)' }}>保存中...</span>}
              </div>

              {type === 'options' ? (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    {((configs[key] || []) as OptionItem[]).map((opt) => (
                      <span key={opt.value} style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '4px 10px', borderRadius: 14, fontSize: 13,
                        border: '1px solid var(--border-color)', background: 'var(--bg-card)',
                      }}>
                        {opt.label}
                        <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>({opt.value})</span>
                        <span onClick={() => removeOption(key, opt.value)}
                          style={{ cursor: 'pointer', color: 'var(--danger, #ef4444)', fontSize: 14, marginLeft: 2 }}>×</span>
                      </span>
                    ))}
                  </div>
                  {editingKey === key ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="显示名称"
                        style={{ flex: 1, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-color)', fontSize: 13 }} />
                      <input value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder="值(英文)"
                        style={{ flex: 1, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-color)', fontSize: 13 }} />
                      <button onClick={() => addOption(key)}
                        style={{ padding: '4px 12px', borderRadius: 6, border: 'none', background: 'var(--primary)', color: '#fff', fontSize: 13, cursor: 'pointer' }}>添加</button>
                      <button onClick={() => { setEditingKey(null); setNewLabel(''); setNewValue(''); }}
                        style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid var(--border-color)', background: 'transparent', fontSize: 13, cursor: 'pointer' }}>取消</button>
                    </div>
                  ) : (
                    <button onClick={() => setEditingKey(key)}
                      style={{ padding: '4px 12px', borderRadius: 6, border: '1px dashed var(--border-color)', background: 'transparent', fontSize: 13, cursor: 'pointer', color: 'var(--text-secondary)' }}>+ 添加选项</button>
                  )}
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    {((configs[key] || []) as string[]).map((icon) => (
                      <span key={icon} style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '4px 8px', borderRadius: 8, fontSize: 20,
                        border: '1px solid var(--border-color)', background: 'var(--bg-card)', cursor: 'default',
                      }}>
                        {icon}
                        <span onClick={() => removeIcon(icon)}
                          style={{ cursor: 'pointer', color: 'var(--danger, #ef4444)', fontSize: 12 }}>×</span>
                      </span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input value={newIcon} onChange={(e) => setNewIcon(e.target.value)} placeholder="输入 emoji"
                      style={{ width: 80, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-color)', fontSize: 16, textAlign: 'center' }} />
                    <button onClick={addIcon}
                      style={{ padding: '4px 12px', borderRadius: 6, border: 'none', background: 'var(--primary)', color: '#fff', fontSize: 13, cursor: 'pointer' }}>添加</button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
