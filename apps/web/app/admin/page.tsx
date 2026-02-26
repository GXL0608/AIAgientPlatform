'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, useAuth } from '../providers';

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

const EXAM_OPTIONS = [
  { label: '无', value: 'none' },
  { label: '中考', value: 'zhongkao' },
  { label: '高考', value: 'gaokao' },
  { label: '四级', value: 'cet4' },
  { label: '六级', value: 'cet6' },
  { label: '托福', value: 'toefl' },
  { label: '雅思', value: 'ielts' },
  { label: 'GRE', value: 'gre' },
];

const JUMP_OPTIONS = [
  { label: '新标签页打开', value: 'new_tab' },
  { label: '页面内嵌套', value: 'embedded' },
  { label: '直接跳转', value: 'redirect' },
];

const CAPABILITY_OPTIONS = [
  { label: '对话教学', value: 'dialogue' },
  { label: '做题', value: 'quiz' },
  { label: '作文批改', value: 'essay_review' },
  { label: '口语练习', value: 'oral_practice' },
  { label: '听力训练', value: 'listening' },
  { label: '公式推导', value: 'formula' },
  { label: '实验模拟', value: 'experiment' },
];

const ICON_OPTIONS = ['🤖', '🎒', '📚', '🎯', '🎓', '✈️', '📝', '🧪', '🔬', '📐', '🌍', '🎨', '🎵', '💻', '🧠', '📖'];

const STAGE_MAP: Record<string, string> = {
  primary: '小学', junior_high: '初中', senior_high: '高中', college: '大学', abroad: '留学',
};
const JUMP_MAP: Record<string, string> = {
  new_tab: '新标签页', embedded: '内嵌', redirect: '跳转',
};

interface Agent {
  id: string; name: string; avatar: string; stage: string; subject: string;
  targetExam: string; capabilities: string[]; teachingStyle: string;
  systemPrompt: string; isPublished: boolean; url: string; jumpMethod: string;
  modelRouting: Record<string, string>;
}

const EMPTY_FORM = {
  name: '', avatar: '🤖', stage: 'junior_high', subject: 'english',
  targetExam: 'none', capabilities: ['dialogue'] as string[],
  teachingStyle: '', systemPrompt: '', url: '', jumpMethod: 'new_tab',
  modelRouting: '{"dialogue":"claude-sonnet"}',
};

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();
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
      targetExam: a.targetExam || 'none',
      capabilities: a.capabilities || ['dialogue'],
      teachingStyle: a.teachingStyle, systemPrompt: a.systemPrompt,
      url: a.url || '', jumpMethod: a.jumpMethod || 'new_tab',
      modelRouting: JSON.stringify(a.modelRouting || {}),
    });
    setShowModal(true);
  };

  const toggleCapability = (cap: string) => {
    setForm((f) => ({
      ...f,
      capabilities: f.capabilities.includes(cap)
        ? f.capabilities.filter((c) => c !== cap)
        : [...f.capabilities, cap],
    }));
  };

  const handleSave = async () => {
    let routing = {};
    try { routing = JSON.parse(form.modelRouting); } catch {}
    const payload = { ...form, modelRouting: routing };
    try {
      if (editId) {
        await fetch(`http://localhost:3001/api/agents/${editId}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch('http://localhost:3001/api/agents', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
          body: JSON.stringify(payload),
        });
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
    if (!confirm('确定删除该智能体？')) return;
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
              <th>图标</th>
              <th>名称</th>
              <th>学段</th>
              <th>学科</th>
              <th>链接</th>
              <th>跳转方式</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => (
              <tr key={a.id}>
                <td style={{ fontSize: 20 }}>{a.avatar || '🤖'}</td>
                <td style={{ fontWeight: 500 }}>{a.name}</td>
                <td>{STAGE_MAP[a.stage] || a.stage}</td>
                <td>{a.subject}</td>
                <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {a.url ? <a href={a.url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>{a.url}</a> : '-'}
                </td>
                <td>{JUMP_MAP[a.jumpMethod] || a.jumpMethod}</td>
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

            {/* 图标选择 */}
            <div className="admin-modal-field">
              <label>图标</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 32, cursor: 'pointer', padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 8 }}
                  onClick={() => setShowIconPicker(!showIconPicker)}>{form.avatar}</span>
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>点击选择图标</span>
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
              <label>考试目标</label>
              <select value={form.targetExam} onChange={(e) => setForm({ ...form, targetExam: e.target.value })}>
                {EXAM_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            <div className="admin-modal-field">
              <label>能力</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {CAPABILITY_OPTIONS.map((c) => (
                  <button key={c.value} type="button"
                    style={{ padding: '4px 12px', borderRadius: 16, fontSize: 12, border: '1px solid var(--border)', cursor: 'pointer',
                      background: form.capabilities.includes(c.value) ? 'var(--primary)' : 'var(--bg-input)',
                      color: form.capabilities.includes(c.value) ? '#fff' : 'var(--text-secondary)' }}
                    onClick={() => toggleCapability(c.value)}>{c.label}</button>
                ))}
              </div>
            </div>

            <div className="admin-modal-field">
              <label>教学风格</label>
              <input value={form.teachingStyle} onChange={(e) => setForm({ ...form, teachingStyle: e.target.value })} placeholder="如：中考冲刺，重点突破" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="admin-modal-field">
                <label>链接地址</label>
                <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://example.com/agent" />
              </div>
              <div className="admin-modal-field">
                <label>跳转方式</label>
                <select value={form.jumpMethod} onChange={(e) => setForm({ ...form, jumpMethod: e.target.value })}>
                  {JUMP_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>

            <div className="admin-modal-field">
              <label>系统提示词</label>
              <textarea value={form.systemPrompt} onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })} placeholder="定义 AI 老师的角色和行为..." />
            </div>

            <div className="admin-modal-field">
              <label>模型路由 (JSON)</label>
              <textarea value={form.modelRouting} onChange={(e) => setForm({ ...form, modelRouting: e.target.value })}
                placeholder='{"dialogue":"claude-sonnet","essay_review":"claude-opus"}' style={{ minHeight: 50, fontFamily: 'monospace', fontSize: 12 }} />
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
