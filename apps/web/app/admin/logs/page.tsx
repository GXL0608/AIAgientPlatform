'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../providers';

interface ConvItem {
  id: string; agentId: string; agentName: string; userName: string;
  title: string; lastMessage: string; updatedAt: string; createdAt: string;
}

interface UsageStats {
  totalConversations: number; totalMessages: number;
  todayMessages: number; activeUsersToday: number;
  dailyMessages: { date: string; count: number }[];
  agentRanking: { name: string; agent_id: string; message_count: number }[];
}

export default function LogsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<'stats' | 'logs'>('stats');
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [conversations, setConversations] = useState<ConvItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedConv, setSelectedConv] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [msgLoading, setMsgLoading] = useState(false);

  const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };

  useEffect(() => {
    if (user && user.role !== 'admin') { router.replace('/'); return; }
  }, [user]);

  useEffect(() => { loadStats(); }, []);
  useEffect(() => { if (tab === 'logs') loadConversations(); }, [tab, page]);

  const loadStats = () => {
    fetch('http://localhost:3001/api/chat/admin/stats', { headers })
      .then((r) => r.json())
      .then((res) => { if (res.code === 0) setStats(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const loadConversations = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (keyword) params.set('keyword', keyword);
    fetch(`http://localhost:3001/api/chat/admin/conversations?${params}`, { headers })
      .then((r) => r.json())
      .then((res) => {
        if (res.code === 0) {
          setConversations(res.data.items || []);
          setTotal(res.data.total || 0);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const loadMessages = (convId: string) => {
    setSelectedConv(convId);
    setMsgLoading(true);
    fetch(`http://localhost:3001/api/chat/admin/conversations/${convId}/messages`, { headers })
      .then((r) => r.json())
      .then((res) => { if (res.code === 0) setMessages(res.data || []); })
      .catch(() => {})
      .finally(() => setMsgLoading(false));
  };

  const totalPages = Math.ceil(total / 20);

  if (user?.role !== 'admin') return null;

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">数据面板</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="admin-action-btn" onClick={() => router.push('/admin')}>← 返回</button>
          <button className={`admin-action-btn ${tab === 'stats' ? 'active' : ''}`}
            style={tab === 'stats' ? { background: 'var(--primary)', color: '#fff' } : {}}
            onClick={() => setTab('stats')}>用量统计</button>
          <button className={`admin-action-btn ${tab === 'logs' ? 'active' : ''}`}
            style={tab === 'logs' ? { background: 'var(--primary)', color: '#fff' } : {}}
            onClick={() => setTab('logs')}>对话日志</button>
        </div>
      </div>

      {tab === 'stats' && (
        <StatsView stats={stats} loading={loading} />
      )}

      {tab === 'logs' && (
        <LogsView
          conversations={conversations} loading={loading} keyword={keyword}
          setKeyword={setKeyword} onSearch={loadConversations}
          page={page} totalPages={totalPages} setPage={setPage}
          selectedConv={selectedConv} messages={messages} msgLoading={msgLoading}
          onSelectConv={loadMessages} onCloseMessages={() => setSelectedConv(null)}
        />
      )}
    </div>
  );
}

/** 用量统计视图 */
function StatsView({ stats, loading }: { stats: UsageStats | null; loading: boolean }) {
  if (loading || !stats) {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>加载中...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 概览卡片 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <StatCard label="总对话数" value={stats.totalConversations} />
        <StatCard label="总消息数" value={stats.totalMessages} />
        <StatCard label="今日消息" value={stats.todayMessages} />
        <StatCard label="今日活跃用户" value={stats.activeUsersToday} />
      </div>

      {/* 最近 7 天趋势 */}
      <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>最近 7 天消息量</div>
        <DailyChart data={stats.dailyMessages} />
      </div>

      {/* 智能体排行 */}
      <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>智能体消息量排行</div>
        {stats.agentRanking.length === 0 ? (
          <div style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>暂无数据</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {stats.agentRanking.map((item, idx) => (
              <div key={item.agent_id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 24, textAlign: 'center', fontSize: 13, fontWeight: 600, color: idx < 3 ? 'var(--primary)' : 'var(--text-tertiary)' }}>
                  {idx + 1}
                </span>
                <span style={{ flex: 1, fontSize: 14 }}>{item.name}</span>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item.message_count} 条</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** 统计卡片 */
function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div style={{
      border: '1px solid var(--border-color)', borderRadius: 8, padding: 16,
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
    }}>
      <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--primary)' }}>{value}</div>
      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</div>
    </div>
  );
}

/** 简易柱状图 */
function DailyChart({ data }: { data: { date: string; count: number }[] }) {
  if (data.length === 0) return <div style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>暂无数据</div>;
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 120 }}>
      {data.map((d) => (
        <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{d.count}</span>
          <div style={{
            width: '100%', maxWidth: 40, borderRadius: 4,
            background: 'var(--primary)', opacity: 0.8,
            height: `${Math.max((d.count / max) * 80, 4)}px`,
          }} />
          <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>{d.date.slice(5)}</span>
        </div>
      ))}
    </div>
  );
}

/** 对话日志视图 */
function LogsView({ conversations, loading, keyword, setKeyword, onSearch, page, totalPages, setPage, selectedConv, messages, msgLoading, onSelectConv, onCloseMessages }: {
  conversations: ConvItem[]; loading: boolean; keyword: string;
  setKeyword: (v: string) => void; onSearch: () => void;
  page: number; totalPages: number; setPage: (p: number) => void;
  selectedConv: string | null; messages: any[]; msgLoading: boolean;
  onSelectConv: (id: string) => void; onCloseMessages: () => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input value={keyword} onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onSearch(); }}
          placeholder="搜索对话标题或内容..." style={{ flex: 1 }} />
        <button className="admin-action-btn" onClick={onSearch}>搜索</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>加载中...</div>
      ) : conversations.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>暂无对话记录</div>
      ) : (
        <>
          <table className="admin-table">
            <thead>
              <tr><th>用户</th><th>智能体</th><th>标题</th><th>最后消息</th><th>时间</th><th>操作</th></tr>
            </thead>
            <tbody>
              {conversations.map((c) => (
                <tr key={c.id}>
                  <td>{c.userName}</td>
                  <td>{c.agentName}</td>
                  <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: 13 }}>{c.lastMessage}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>{c.updatedAt?.slice(0, 16)}</td>
                  <td><button className="admin-action-btn" onClick={() => onSelectConv(c.id)}>查看</button></td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '8px 0' }}>
              <button className="admin-action-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>上一页</button>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: '32px' }}>{page} / {totalPages}</span>
              <button className="admin-action-btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>下一页</button>
            </div>
          )}
        </>
      )}

      {selectedConv && (
        <MessageModal messages={messages} loading={msgLoading} onClose={onCloseMessages} />
      )}
    </div>
  );
}

/** 消息详情弹窗 */
function MessageModal({ messages, loading, onClose }: { messages: any[]; loading: boolean; onClose: () => void }) {
  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640, maxHeight: '80vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div className="admin-modal-title">对话详情</div>
          <button className="admin-action-btn" onClick={onClose}>关闭</button>
        </div>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-secondary)' }}>加载中...</div>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-secondary)' }}>暂无消息</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((msg) => (
              <div key={msg.id} style={{
                padding: '8px 12px', borderRadius: 8, fontSize: 14, lineHeight: 1.6,
                background: msg.role === 'user' ? 'var(--primary-light, rgba(79,70,229,0.08))' : 'var(--bg-input, #f5f5f5)',
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
              }}>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>
                  {msg.role === 'user' ? '用户' : 'AI'} · {msg.createdAt?.slice(11, 16)}
                </div>
                <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{msg.content}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
