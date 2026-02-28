'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../providers';

interface LlmModel {
  id: string;
  name: string;
  modelId: string;
}

interface LlmProvider {
  id: string;
  name: string;
  baseURL: string;
  apiKey: string;
  models: LlmModel[];
  enabled: boolean;
}

const EMPTY_PROVIDER: LlmProvider = {
  id: '', name: '', baseURL: '', apiKey: '', models: [], enabled: true,
};

const EMPTY_MODEL: LlmModel = { id: '', name: '', modelId: '' };

export default function ModelsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [providers, setProviders] = useState<LlmProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [form, setForm] = useState<LlmProvider>(EMPTY_PROVIDER);

  useEffect(() => {
    if (user && user.role !== 'admin') { router.replace('/'); return; }
  }, [user]);

  useEffect(() => { loadProviders(); }, []);

  const loadProviders = () => {
    fetch('http://localhost:3001/api/llm/providers', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then((r) => r.json())
      .then((res) => { if (res.code === 0) setProviders(res.data || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    await fetch('http://localhost:3001/api/llm/providers', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify({ providers }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const openAdd = () => {
    setForm({ ...EMPTY_PROVIDER, id: `provider_${Date.now()}` });
    setEditIdx(-1);
  };

  const openEdit = (idx: number) => {
    setForm({ ...providers[idx], models: [...providers[idx].models] });
    setEditIdx(idx);
  };

  const saveForm = () => {
    if (!form.name.trim() || !form.baseURL.trim() || !form.apiKey.trim()) return;
    if (editIdx === -1) {
      setProviders([...providers, form]);
    } else if (editIdx !== null) {
      const updated = [...providers];
      updated[editIdx] = form;
      setProviders(updated);
    }
    setEditIdx(null);
  };

  const removeProvider = (idx: number) => {
    setProviders(providers.filter((_, i) => i !== idx));
  };

  const toggleEnabled = (idx: number) => {
    const updated = [...providers];
    updated[idx] = { ...updated[idx], enabled: !updated[idx].enabled };
    setProviders(updated);
  };

  const addModel = () => {
    setForm({ ...form, models: [...form.models, { ...EMPTY_MODEL, id: `model_${Date.now()}` }] });
  };

  const updateModel = (mIdx: number, field: keyof LlmModel, value: string) => {
    const models = [...form.models];
    models[mIdx] = { ...models[mIdx], [field]: value };
    setForm({ ...form, models });
  };

  const removeModel = (mIdx: number) => {
    setForm({ ...form, models: form.models.filter((_, i) => i !== mIdx) });
  };

  if (user?.role !== 'admin') return null;

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">模型管理</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {saved && <span style={{ fontSize: 13, color: 'var(--primary)' }}>已保存</span>}
          <button className="admin-action-btn" onClick={() => router.push('/admin')}>← 返回</button>
          <button className="admin-action-btn" onClick={openAdd}>+ 添加提供商</button>
          <button className="admin-add-btn" onClick={handleSave} disabled={saving}>{saving ? '保存中...' : '保存配置'}</button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>加载中...</div>
      ) : providers.length === 0 && editIdx === null ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
          暂无模型提供商，点击「添加提供商」开始配置
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {providers.map((p, idx) => (
            <div key={p.id} style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 16, opacity: p.enabled ? 1 : 0.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{p.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-tertiary)', marginLeft: 8 }}>{p.baseURL}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="admin-action-btn" onClick={() => toggleEnabled(idx)}>{p.enabled ? '禁用' : '启用'}</button>
                  <button className="admin-action-btn" onClick={() => openEdit(idx)}>编辑</button>
                  <button className="admin-action-btn" style={{ color: '#EF4444' }} onClick={() => removeProvider(idx)}>删除</button>
                </div>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                模型：{p.models.length > 0 ? p.models.map((m) => m.name).join('、') : '无'}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 编辑弹窗 */}
      {editIdx !== null && (
        <div className="admin-modal-overlay" onClick={() => setEditIdx(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="admin-modal-title">{editIdx === -1 ? '添加提供商' : '编辑提供商'}</div>
            <div className="admin-modal-field">
              <label>提供商名称</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="如：OpenAI、DeepSeek、火山引擎" />
            </div>
            <div className="admin-modal-field">
              <label>API Base URL</label>
              <input value={form.baseURL} onChange={(e) => setForm({ ...form, baseURL: e.target.value })} placeholder="https://api.openai.com/v1" />
            </div>
            <div className="admin-modal-field">
              <label>API Key</label>
              <input type="password" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} placeholder="sk-..." />
            </div>

            {/* 模型列表 */}
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ fontSize: 14, fontWeight: 600 }}>模型列表</label>
                <button className="admin-action-btn" onClick={addModel} style={{ fontSize: 12 }}>+ 添加模型</button>
              </div>
              {form.models.map((m, mIdx) => (
                <div key={mIdx} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                  <input style={{ flex: 1 }} value={m.id} onChange={(e) => updateModel(mIdx, 'id', e.target.value)} placeholder="模型 Key（如 gpt-4o）" />
                  <input style={{ flex: 1 }} value={m.name} onChange={(e) => updateModel(mIdx, 'name', e.target.value)} placeholder="显示名称" />
                  <input style={{ flex: 1 }} value={m.modelId} onChange={(e) => updateModel(mIdx, 'modelId', e.target.value)} placeholder="实际模型 ID" />
                  <button className="admin-action-btn" style={{ color: '#EF4444', flexShrink: 0 }} onClick={() => removeModel(mIdx)}>×</button>
                </div>
              ))}
              {form.models.length === 0 && (
                <div style={{ fontSize: 13, color: 'var(--text-tertiary)', padding: '8px 0' }}>暂无模型，点击上方按钮添加</div>
              )}
            </div>

            <div className="admin-modal-actions">
              <button className="admin-action-btn" onClick={() => setEditIdx(null)}>取消</button>
              <button className="admin-add-btn" onClick={saveForm}>确定</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
