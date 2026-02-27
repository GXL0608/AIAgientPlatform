'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, useAuth } from '../providers';
import { useDialog } from '../components/Dialog';

const STAGE_OPTIONS = [
  { label: '小学', value: 'primary' },
  { label: '初中', value: 'junior_high' },
  { label: '高中', value: 'senior_high' },
  { label: '大学', value: 'college' },
  { label: '留学', value: 'abroad' },
];

const SUBJECT_OPTIONS = [
  { label: '英语', value: 'english' },
  { label: '数学', value: 'math' },
  { label: '语文', value: 'chinese' },
  { label: '物理', value: 'physics' },
  { label: '化学', value: 'chemistry' },
  { label: '生物', value: 'biology' },
  { label: '历史', value: 'history' },
  { label: '地理', value: 'geography' },
  { label: '政治', value: 'politics' },
  { label: '通用', value: 'general' },
];

const JUMP_OPTIONS = [
  { label: '新标签页打开', value: 'new_tab' },
  { label: '页面内嵌套', value: 'embedded' },
  { label: '直接跳转', value: 'redirect' },
];

const ICON_OPTIONS = ['🤖', '🎒', '📚', '🎯', '🎓', '✈️', '📝', '🧪', '🔬', '📐', '🌍', '🎨', '🎵', '💻', '🧠', '📖'];

const STAGE_MAP: Record<string, string> = {
  primary: '小学', junior_high: '初中', senior_high: '高中', college: '大学', abroad: '留学',
};

interface Agent {
  id: string; name: string; avatar: string; stage: string; subject: string;
  teachingStyle: string; systemPrompt: string; isPublished: boolean;
  url: string; jumpMethod: string;
  pricingType?: string; monthlyPrice?: number; quarterlyPrice?: number;
  yearlyPrice?: number; trialDays?: number; dailyFreeQuota?: number;
}

const EMPTY_FORM = {
  name: '', avatar: '🤖', stage: 'junior_high', subject: 'english',
  teachingStyle: '', systemPrompt: '', url: '', jumpMethod: 'new_tab',
  pricingType: 'free', monthlyPrice: '', quarterlyPrice: '', yearlyPrice: '',
  trialDays: '0', dailyFreeQuota: '0',
};

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { confirm } = useDialog();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showIconPicker, setShowIconPicker] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'admin') { router.replace('/'); return; }
  }, [user]);

  const loadAgents = () => {
    setLoading(true);
    apiClient.getAgentsAdmin().then((data: any) => setAgents(data)).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { loadAgents(); }, []);

  const openCreate = () => { setEditId(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (a: Agent) => {
    setEditId(a.id);
    setForm({
      name: a.name, avatar: a.avatar || '🤖', stage: a.stage, subject: a.subject,
      teachingStyle: a.teachingStyle, systemPrompt: a.systemPrompt,
      url: a.url || '', jumpMethod: a.jumpMethod || 'new_tab',
      pricingType: a.pricingType || 'free',
      monthlyPrice: a.monthlyPrice ? String(a.monthlyPrice / 100) : '',
      quarterlyPrice: a.quarterlyPrice ? String(a.quarterlyPrice / 100) : '',
      yearlyPrice: a.yearlyPrice ? String(a.yearlyPrice / 100) : '',
      trialDays: String(a.trialDays || 0),
      dailyFreeQuota: String(a.dailyFreeQuota || 0),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    const payload: any = {
      name: form.name, avatar: form.avatar, stage: form.stage, subject: form.subject,
      teachingStyle: form.teachingStyle, systemPrompt: form.systemPrompt,
      url: form.url, jumpMethod: form.jumpMethod,
      pricingType: form.pricingType,
      monthlyPrice: Math.round(Number(form.monthlyPrice || 0) * 100),
      quarterlyPrice: Math.round(Number(form.quarterlyPrice || 0) * 100),
      yearlyPrice: Math.round(Number(form.yearlyPrice || 0) * 100),
      trialDays: Number(form.trialDays || 0),
      dailyFreeQuota: Number(form.dailyFreeQuota || 0),
    };
    try {
      const headers: any = { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` };
      if (editId) {
        await fetch(`http://localhost:3001/api/agents/${editId}`, { method: 'PUT', headers, body: JSON.stringify(payload) });
      } else {
        await fetch('http://localhost:3001/api/agents', { method: 'POST', headers, body: JSON.stringify(payload) });
      }
      setShowModal(false);
      loadAgents();
    } catch {}
  };

  const handlePublish = async (id: string, published: boolean) => {
    const action = published ? 'unpublish' : 'publish';
    await fetch(`http://localhost:3001/api/agents/${id}/${action}`, {
      method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    loadAgents();
  };

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: '删除智能体',
      message: '确定删除该智能体？此操作不可撤销。',
      confirmText: '删除',
      cancelText: '取消',
      type: 'danger',
    });
    if (!ok) return;
    await fetch(`http://localhost:3001/api/agents/${id}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    loadAgents();
  };

  if (user?.role !== 'admin') return null;

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">智能体管理</h1>
        <button className="admin-add-btn" onClick={openCreate}>+ 创建智能体</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>加载中...</div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>图标</th><th>名称</th><th>学段</th><th>学科</th><th>定价</th><th>状态</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => (
              <tr key={a.id}>
                <td style={{ fontSize: 20 }}>{a.avatar || '🤖'}</td>
                <td style={{ fontWeight: 500 }}>{a.name}</td>
                <td>{STAGE_MAP[a.stage] || a.stage}</td>
                <td>{a.subject}</td>
                <td>
                  {a.pricingType === 'paid'
                    ? <span style={{ color: 'var(--primary)', fontWeight: 500 }}>¥{((a.monthlyPrice || 0) / 100)}/月</span>
                    : <span style={{ color: 'var(--text-tertiary)' }}>免费{a.dailyFreeQuota ? ` (${a.dailyFreeQuota}次/天)` : ''}</span>}
                </td>
                <td>
                  <span className={`admin-status ${a.isPublished ? 'published' : 'draft'}`}>
                    {a.isPublished ? '已发布' : '草稿'}
                  </span>
                </td>
                <td>
                  <button className="admin-action-btn" onClick={() => openEdit(a)}>编辑</button>
                  <button className="admin-action-btn" onClick={() => handlePublish(a.id, a.isPublished)}>
                    {a.isPublished ? '下架' : '发布'}
                  </button>
                  <button className="admin-action-btn danger" onClick={() => handleDelete(a.id)}>删除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editId ? '编辑智能体' : '创建智能体'}</h2>

            {/* 基本信息 */}
            <div className="admin-modal-field">
              <label>图标</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 32, cursor: 'pointer', padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 8 }}
                  onClick={() => setShowIconPicker(!showIconPicker)}>{form.avatar}</span>
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>点击选择</span>
              </div>
              {showIconPicker && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, padding: 8, background: 'var(--bg-input)', borderRadius: 8 }}>
                  {ICON_OPTIONS.map((icon) => (
                    <span key={icon} style={{ fontSize: 22, cursor: 'pointer', padding: 4, borderRadius: 6,
                      background: form.avatar === icon ? 'var(--primary-light)' : 'transparent' }}
                      onClick={() => { setForm({ ...form, avatar: icon }); setShowIconPicker(false); }}>{icon}</span>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-modal-field">
              <label>名称</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="如：初中英语老师" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="admin-modal-field">
                <label>学段</label>
                <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
                  {STAGE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="admin-modal-field">
                <label>学科</label>
                <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                  {SUBJECT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>

            <div className="admin-modal-field">
              <label>教学风格</label>
              <input value={form.teachingStyle} onChange={(e) => setForm({ ...form, teachingStyle: e.target.value })} placeholder="如：中考冲刺，重点突破" />
            </div>

            <div className="admin-modal-field">
              <label>外部链接 <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 400 }}>（留空则使用内置对话）</span></label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
                <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://example.com/agent" />
                <select value={form.jumpMethod} onChange={(e) => setForm({ ...form, jumpMethod: e.target.value })} style={{ width: 130 }}>
                  {JUMP_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>

            <div className="admin-modal-field">
              <label>系统提示词</label>
              <textarea value={form.systemPrompt} onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })} placeholder="定义 AI 老师的角色和行为..." />
            </div>

            {/* 定价设置 */}
            <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: 'var(--text-primary)' }}>定价设置</div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                  <input type="radio" name="pricingType" value="free" checked={form.pricingType === 'free'}
                    onChange={() => setForm({ ...form, pricingType: 'free' })} /> 免费
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                  <input type="radio" name="pricingType" value="paid" checked={form.pricingType === 'paid'}
                    onChange={() => setForm({ ...form, pricingType: 'paid' })} /> 付费
                </label>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>每日免费次数</span>
                  <input type="number" value={form.dailyFreeQuota} onChange={(e) => setForm({ ...form, dailyFreeQuota: e.target.value })}
                    style={{ width: 60, padding: '2px 6px', borderRadius: 6, border: '1px solid var(--border-color)', fontSize: 13, textAlign: 'center' }} />
                </div>
              </div>
              {form.pricingType === 'paid' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8 }}>
                  <div className="admin-modal-field">
                    <label>月价 (元)</label>
                    <input type="number" step="0.01" value={form.monthlyPrice} placeholder="19"
                      onChange={(e) => {
                        const m = e.target.value;
                        const mNum = Number(m);
                        setForm({ ...form, monthlyPrice: m,
                          quarterlyPrice: mNum ? String(Math.round(mNum * 2.7 * 100) / 100) : '',
                          yearlyPrice: mNum ? String(Math.round(mNum * 9.6 * 100) / 100) : '',
                        });
                      }} />
                  </div>
                  <div className="admin-modal-field">
                    <label>季价 (元) <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>9折</span></label>
                    <input type="number" step="0.01" value={form.quarterlyPrice} placeholder="51"
                      onChange={(e) => setForm({ ...form, quarterlyPrice: e.target.value })} />
                  </div>
                  <div className="admin-modal-field">
                    <label>年价 (元) <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>8折</span></label>
                    <input type="number" step="0.01" value={form.yearlyPrice} placeholder="182"
                      onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })} />
                  </div>
                  <div className="admin-modal-field">
                    <label>试用天数</label>
                    <input type="number" value={form.trialDays} placeholder="3"
                      onChange={(e) => setForm({ ...form, trialDays: e.target.value })} />
                  </div>
                </div>
              )}
            </div>

            <div className="admin-modal-actions">
              <button className="admin-modal-cancel" onClick={() => setShowModal(false)}>取消</button>
              <button className="admin-modal-submit" onClick={handleSave}>{editId ? '保存' : '创建'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
