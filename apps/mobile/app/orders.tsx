import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { apiClient } from './providers';

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: '待支付', color: '#F59E0B' },
  paid: { label: '已支付', color: '#10B981' },
  failed: { label: '失败', color: '#EF4444' },
};

export default function OrdersScreen() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const loadOrders = (p: number) => {
    setLoading(true);
    apiClient.getMyOrders(p, 20).then((res) => {
      setOrders(res.items);
      setTotal(res.total);
      setPage(res.page);
    }).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { loadOrders(1); }, []);

  const totalPages = Math.ceil(total / 20);

  const renderItem = ({ item }: { item: any }) => {
    const st = STATUS_MAP[item.status] || { label: item.status, color: '#6B7280' };
    return (
      <View style={s.card}>
        <View style={s.cardTop}>
          <Text style={s.cardType}>
            {item.order_type === 'bundle' ? '组合包' : '智能体'} · {item.billing_cycle}
          </Text>
          <View style={[s.statusBadge, { backgroundColor: st.color + '20' }]}>
            <Text style={[s.statusText, { color: st.color }]}>{st.label}</Text>
          </View>
        </View>
        <View style={s.cardBottom}>
          <Text style={s.amount}>¥{(item.amount / 100).toFixed(2)}</Text>
          <Text style={s.time}>{item.created_at ? new Date(item.created_at).toLocaleString() : ''}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: true, title: '订单记录', headerStyle: { backgroundColor: '#FFF' }, headerShadowVisible: false, headerBackTitle: '返回' }} />
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={s.list}
        refreshing={loading}
        onRefresh={() => loadOrders(1)}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyIcon}>📋</Text>
            <Text style={s.emptyText}>{loading ? '加载中...' : '暂无订单记录'}</Text>
          </View>
        }
        ListFooterComponent={totalPages > 1 ? (
          <View style={s.pager}>
            <TouchableOpacity disabled={page <= 1} onPress={() => loadOrders(page - 1)} style={[s.pageBtn, page <= 1 && s.pageBtnDisabled]}>
              <Text style={s.pageBtnText}>←</Text>
            </TouchableOpacity>
            <Text style={s.pageInfo}>{page}/{totalPages}</Text>
            <TouchableOpacity disabled={page >= totalPages} onPress={() => loadOrders(page + 1)} style={[s.pageBtn, page >= totalPages && s.pageBtnDisabled]}>
              <Text style={s.pageBtnText}>→</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  list: { padding: 16 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 14, color: '#AEAEB2' },
  card: { backgroundColor: '#FFF', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#F2F2F7' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardType: { fontSize: 13, color: '#86868B' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: '500' },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amount: { fontSize: 16, fontWeight: '600', color: '#1D1D1F' },
  time: { fontSize: 12, color: '#AEAEB2' },
  pager: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 16 },
  pageBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E8E8ED' },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText: { fontSize: 14, color: '#1D1D1F' },
  pageInfo: { fontSize: 13, color: '#86868B' },
});
