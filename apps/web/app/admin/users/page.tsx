'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../providers';
import { useDialog } from '../../components/Dialog';

interface User {
  id: string; phone?: string; username?: string; nickname: string;
  avatar?: string; role: string; currentStage?: string; targetExam?: string; createdAt: string;
}

interface UserStats {
  conversations: number; messages: number; activeSubscriptions: number;
}

export default function UsersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { confirm } = useDialog();
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [statsMap, setStatsMap] = useState<Record<string, UserStats>>({});
  const pageSize = 20;

  useEffect(() => {
    if (user && user.role !== 'admin') { router.replace('/'); return; }
  }, [user]);

  const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

  const loadUsers = (p = page, kw = keyword) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), pageSize: String(pageSize) });
    if (kw) params.set('keyword', kw);
    fetch(`http://localhost:3001/api/auth/users?${params}`, { headers: headers() })
      .then((r) => r.json())
      .then((res) => {
        if (res.code === 0) { setUsers(res.data.items); setTotal(res.data.total); }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, []);

  const handleSearch = () => { setPage(1); loadUsers(1, keyword); };

  const loadStats = async (userId: string) => {
    if (statsMap[userId]) return;
    const res = await fetch(`http://localhost:3001/api/auth/users/${userId}/stats`, { headers: headers() }).then((r) => r.json());
    if (res.code === 0) setStatsMap((prev) => ({ ...prev, [userId]: res.data }));
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    await fetch(`http://localhost:3001/api/auth/users/${userId}/role`, {
      method: 'PUT', headers: { ...headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole }),
    });
    loadUsers();
  };

  const handleDelete = async (u: User) => {
    const ok = await confirm({
      title: '删除用户', message: `确定删除用户「${u.nickname}」？该操作将删除其所有数据，不可撤销。`,
      confirmText: '删除', cancelText: '取消', type: 'danger',
    });
    if (!ok) return;
    await fetch(`http://localhost:3001/api/auth/users/${u.id}`, { method: 'DELETE', headers: headers() });
    loadUsers();
  };

  const totalPages = Math.ceil(total / pageSize);

  if (user?.role !== 'admin') return null;

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">用户管理 <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-tertiary)' }}>({total} 人)</span></h1>
        <button className="admin-action-btn" onClick={() => router.push('/admin')}>← 返回</button>
      </div>

      {/* 搜索 */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input value={keyword} onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="搜索昵称、手机号、用户名..."
          style={{ flex: 1, padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border-color)', fontSize: 13 }} />
        <button onClick={handleSearch}
          style={{ padding: '6px 16px', borderRadius: 6, border: 'none', background: 'var(--primary)', color: '#fff', fontSize: 13, cursor: 'pointer' }}>搜索</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>加载中...</div>
      ) : (
        <>
          <table className="admin-table">
            <thead>
              <tr><th>昵称</th><th>账号</th><th>角色</th><th>注册时间</th><th>统计</th><th>操作</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 500 }}>{u.nickname}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {u.phone || u.username || '-'}
                  </td>
                  <td>
                    <span className={`admin-status ${u.role === 'admin' ? 'published' : 'draft'}`}>
                      {u.role === 'admin' ? '管理员' : '用户'}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString('zh-CN') : '-'}
                  </td>
                  <td style={{ fontSize: 12 }}>
                    {statsMap[u.id] ? (
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {statsMap[u.id].conversations}对话 / {statsMap[u.id].messages}消息 / {statsMap[u.id].activeSubscriptions}订阅
                      </span>
                    ) : (
                      <span onClick={() => loadStats(u.id)}
                        style={{ color: 'var(--primary)', cursor: 'pointer' }}>查看</span>
                    )}
                  </td>
                  <td>
                    {u.role !== 'admin' ? (
                      <>
                        <button className="admin-action-btn" onClick={() => handleRoleChange(u.id, 'admin')}>设为管理员</button>
                        <button className="admin-action-btn danger" onClick={() => handleDelete(u)}>删除</button>
                      </>
                    ) : (
                      <button className="admin-action-btn" onClick={() => handleRoleChange(u.id, 'user')}>取消管理员</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* 分页 */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16 }}>
              <button disabled={page <= 1} onClick={() => { setPage(page - 1); loadUsers(page - 1); }}
                style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid var(--border-color)', background: 'transparent', cursor: page <= 1 ? 'default' : 'pointer', fontSize: 13 }}>上一页</button>
              <span style={{ padding: '4px 8px', fontSize: 13, color: 'var(--text-secondary)' }}>{page} / {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => { setPage(page + 1); loadUsers(page + 1); }}
                style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid var(--border-color)', background: 'transparent', cursor: page >= totalPages ? 'default' : 'pointer', fontSize: 13 }}>下一页</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
