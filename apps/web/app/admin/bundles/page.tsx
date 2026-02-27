'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../providers';
import { useDialog } from '../../components/Dialog';

interface Bundle {
  id: string; name: string; description: string;
  monthlyPrice: number; quarterlyPrice: number; yearlyPrice: number;
  agentIds: string[]; status: string; sortOrder: number;
}

interface Agent {
  id: string; name: string; avatar: string;
}

const EMPTY_FORM = {
  name: '', description: '', agentIds: [] as string[],
  monthlyPrice: '', quarterlyPrice: '', yearlyPrice: '',
  status: 'active', sortOrder: '0',
};

export default function BundlesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { confirm } = useDialog();
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (user && user.role !== 'admin') { router.replace('/'); return; }
  }, [user]);

  const headers = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([
      fetch('http://localhost:3001/api/bundles/admin', { headers: headers() }).then((r) => r.json()),
      fetch('http://localhost:3001/api/agents/admin', { headers: headers() }).then((r) => r.json()),
    ]).then(([bRes, aRes]) => {
      if (bRes.code === 0) setBundles(bRes.data);
      if (aRes.code === 0) setAgents(aRes.data);
    }).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setEditId(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (b: Bundle) => {
    setEditId(b.id);
    setForm({
      name: b.name, description: b.description,
      agentIds: b.agentIds || [],
      monthlyPrice: b.monthlyPrice ? String(b.monthlyPrice / 100) : '',
      quarterlyPrice: b.quarterlyPrice ? String(b.quarterlyPrice / 100) : '',
      yearlyPrice: b.yearlyPrice ? String(b.yearlyPrice / 100) : '',
      status: b.status || 'active', sortOrder: String(b.sortOrder || 0),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    const payload = {
      name: form.name, description: form.description,
      agentIds: form.agentIds, status: form.status,
      monthlyPrice: Math.round(Number(form.monthlyPrice || 0) * 100),
      quarterlyPrice: Math.round(Number(form.quarterlyPrice || 0) * 100),
      yearlyPrice: Math.round(Number(form.yearlyPrice || 0) * 100),
      sortOrder: Number(form.sortOrder || 0),
    };
    try {
      if (editId) {
        await fetch(`http://localhost:3001/api/bundles/${editId}`, { method: 'PUT', headers: headers(), body: JSON.stringify(payload) });
      } else {
        await fetch('http://localhost:3001/api/bundles', { method: 'POST', headers: headers(), body: JSON.stringify(payload) });
      }
      setShowModal(false);
      loadData();
    } catch {}
  };

  const handleDelete = async (id: string) => {
    const ok = await confirm({ title: '删除组合包', message: '确定删除该组合包？', confirmText: '删除', cancelText: '取消', type: 'danger' });
    if (!ok) return;
    await fetch(`http://localhost:3001/api/bundles/${id}`, { method: 'DELETE', headers: headers() });
    loadData();
  };

  const toggleAgent = (agentId: string) => {
    const next = form.agentIds.includes(agentId)
      ? form.agentIds.filter((id) => id !== agentId)
      : [...form.agentIds, agentId];
    setForm({ ...form, agentIds: next });
  };

  if (user?.role !== 'admin') return null;

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">组合包管理</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="admin-action-btn" onClick={() => router.push('/admin')}>← 返回智能体管理</button>
          <button className="admin-add-btn" onClick={openCreate}>+ 创建组合包</button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>加载中...</div>
      ) : bundles.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>暂无组合包，点击上方按钮创建</div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr><th>名称</th><th>包含智能体</th><th>月价</th><th>状态</th><th>操作</th></tr>
          </thead>
          <tbody>
            {bundles.map((b) => (
              <tr key={b.id}>
                <td style={{ fontWeight: 500 }}>{b.name}</td>
                <td>{b.agentIds.length} 个智能体</td>
                <td><span style={{ color: 'var(--primary)', fontWeight: 500 }}>¥{(b.monthlyPrice / 100).toFixed(0)}/月</span></td>
                <td>
                  <span className={`admin-status ${b.status === 'active' ? 'published' : 'draft'}`}>
                    {b.status === 'active' ? '上架' : '下架'}
                  </span>
                </td>
                <td>
                  <button className="admin-action-btn" onClick={() => openEdit(b)}>编辑</button>
                  <button className="admin-action-btn danger" onClick={() => handleDelete(b.id)}>删除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <h2>{editId ? '编辑组合包' : '创建组合包'}</h2>

            <div className="admin-modal-field">
              <label>名称</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="如：全科英语套餐" />
            </div>

            <div className="admin-modal-field">
              <label>描述</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="组合包描述" rows={2} />
            </div>

            {/* 选择智能体 */}
            <div className="admin-modal-field">
              <label>包含智能体 <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 400 }}>（已选 {form.agentIds.length} 个）</span></label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 160, overflowY: 'auto', padding: 8, border: '1px solid var(--border-color)', borderRadius: 8 }}>
                {agents.map((a) => {
                  const selected = form.agentIds.includes(a.id);
                  return (
                    <span key={a.id} onClick={() => toggleAgent(a.id)} style={{
                      padding: '4px 10px', borderRadius: 14, fontSize: 12, cursor: 'pointer',
                      border: `1px solid ${selected ? 'var(--primary)' : 'var(--border-color)'}`,
                      background: selected ? 'var(--primary-light, rgba(59,130,246,0.1))' : 'transparent',
                      color: selected ? 'var(--primary)' : 'var(--text-secondary)',
                    }}>{a.avatar || '🤖'} {a.name}</span>
                  );
                })}
              </div>
            </div>

            {/* 定价 */}
            <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>定价设置</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div className="admin-modal-field">
                  <label>月价 (元)</label>
                  <input type="number" step="0.01" value={form.monthlyPrice} placeholder="49"
                    onChange={(e) => {
                      const m = e.target.value; const mNum = Number(m);
                      setForm({ ...form, monthlyPrice: m,
                        quarterlyPrice: mNum ? String(Math.round(mNum * 2.7 * 100) / 100) : '',
                        yearlyPrice: mNum ? String(Math.round(mNum * 9.6 * 100) / 100) : '',
                      });
                    }} />
                </div>
                <div className="admin-modal-field">
                  <label>季价 (元)</label>
                  <input type="number" step="0.01" value={form.quarterlyPrice} placeholder="132"
                    onChange={(e) => setForm({ ...form, quarterlyPrice: e.target.value })} />
                </div>
                <div className="admin-modal-field">
                  <label>年价 (元)</label>
                  <input type="number" step="0.01" value={form.yearlyPrice} placeholder="470"
                    onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })} />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="admin-modal-field">
                <label>状态</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">上架</option>
                  <option value="inactive">下架</option>
                </select>
              </div>
              <div className="admin-modal-field">
                <label>排序权重</label>
                <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
              </div>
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
