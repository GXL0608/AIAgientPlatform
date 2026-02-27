'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '../../providers';
import { useI18n } from '../../i18n';
import type { PaymentOrder } from '@edu/types';

export default function OrdersPage() {
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const router = useRouter();
  const { t } = useI18n();

  const loadOrders = (p: number) => {
    setLoading(true);
    apiClient.getMyOrders(p, 20).then((res) => {
      setOrders(res.items);
      setTotal(res.total);
      setPage(res.page);
    }).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { loadOrders(1); }, []);

  const statusLabel = (s: string) => {
    const map: Record<string, string> = { pending: t('sub.orderPending'), paid: t('sub.orderPaid'), failed: t('sub.orderFailed') };
    return map[s] || s;
  };
  const statusColor = (s: string) => {
    const map: Record<string, string> = { pending: '#F59E0B', paid: '#10B981', failed: '#EF4444' };
    return map[s] || '#6B7280';
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={() => router.back()} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 'var(--fs-18)', color: 'var(--text-primary)' }}>←</button>
        <h1 style={{ fontSize: 'var(--fs-22)', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{t('sub.orders')}</h1>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>{t('common.loading')}</div>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-tertiary)' }}>
          <div style={{ fontSize: 'var(--fs-48)', marginBottom: 16 }}>📋</div>
          <div style={{ fontSize: 'var(--fs-14)' }}>暂无订单记录</div>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {orders.map((order: any) => (
              <div key={order.id} style={{
                background: 'var(--bg-card)', borderRadius: 10, padding: 14,
                border: '1px solid var(--border-color)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 'var(--fs-13)', color: 'var(--text-secondary)' }}>
                    {order.order_type === 'bundle' ? '组合包' : '智能体'} · {order.billing_cycle}
                  </span>
                  <span style={{
                    fontSize: 'var(--fs-12)', padding: '2px 8px', borderRadius: 8,
                    background: statusColor(order.status) + '20', color: statusColor(order.status),
                  }}>{statusLabel(order.status)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 'var(--fs-16)', fontWeight: 600, color: 'var(--text-primary)' }}>
                    ¥{(order.amount / 100).toFixed(2)}
                  </span>
                  <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-tertiary)' }}>
                    {order.created_at ? new Date(order.created_at).toLocaleString() : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
              <button disabled={page <= 1} onClick={() => loadOrders(page - 1)}
                style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid var(--border-color)', background: 'var(--bg-card)', cursor: page <= 1 ? 'default' : 'pointer' }}>←</button>
              <span style={{ padding: '4px 12px', fontSize: 'var(--fs-13)', color: 'var(--text-secondary)' }}>{page}/{totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => loadOrders(page + 1)}
                style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid var(--border-color)', background: 'var(--bg-card)', cursor: page >= totalPages ? 'default' : 'pointer' }}>→</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
