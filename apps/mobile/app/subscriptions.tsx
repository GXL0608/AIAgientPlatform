import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Stack } from 'expo-router';
import { apiClient } from './providers';

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  active: { label: '生效中', color: '#10B981' },
  trial: { label: '试用中', color: '#F59E0B' },
  expired: { label: '已过期', color: '#9CA3AF' },
  cancelled: { label: '已取消', color: '#EF4444' },
};
const CYCLE_MAP: Record<string, string> = {
  monthly: '月付', quarterly: '季付', yearly: '年付',
};

export default function SubscriptionsScreen() {
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    apiClient.getMySubscriptions()
      .then(setSubs).catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCancelAutoRenew = (sub: any) => {
    Alert.alert('取消自动续费', '确定要取消自动续费吗？到期后将不再自动扣款。', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定', style: 'destructive', onPress: async () => {
          await apiClient.cancelAutoRenew(sub.id).catch(() => {});
          setSubs((prev) => prev.map((s) => s.id === sub.id ? { ...s, autoRenew: false } : s));
        },
      },
    ]);
  };

  const handleCancelSub = (sub: any) => {
    Alert.alert('取消订阅', '确定要取消此订阅吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定', style: 'destructive', onPress: async () => {
          await apiClient.cancelSubscription(sub.id).catch(() => {});
          setSubs((prev) => prev.filter((s) => s.id !== sub.id));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: true, title: '我的订阅', headerStyle: { backgroundColor: '#FFF' }, headerShadowVisible: false, headerBackTitle: '返回' }} />
      <ScrollView contentContainerStyle={s.content}>
        {loading ? (
          <View style={s.empty}><Text style={s.emptyText}>加载中...</Text></View>
        ) : subs.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>📭</Text>
            <Text style={s.emptyText}>暂无订阅</Text>
            <Text style={s.emptyHint}>去智能体商店订阅 AI 老师</Text>
            <TouchableOpacity style={s.goBtn} onPress={() => router.push('/(tabs)/discover')}>
              <Text style={s.goBtnText}>去看看</Text>
            </TouchableOpacity>
          </View>
        ) : (
          subs.map((sub) => {
            const st = STATUS_MAP[sub.status] || { label: sub.status, color: '#6B7280' };
            return (
              <View key={sub.id} style={s.card}>
                <View style={s.cardHeader}>
                  <View style={s.cardAgent}>
                    <Text style={s.cardAvatar}>{sub.agentAvatar || '🤖'}</Text>
                    <Text style={s.cardName}>{sub.agentName}</Text>
                  </View>
                  <View style={[s.statusBadge, { backgroundColor: st.color + '20' }]}>
                    <Text style={[s.statusText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>
                <View style={s.cardMeta}>
                  <Text style={s.metaText}>计费周期: {CYCLE_MAP[sub.billingCycle] || sub.billingCycle}</Text>
                  <Text style={s.metaText}>到期日期: {sub.endDate ? new Date(sub.endDate).toLocaleDateString() : '-'}</Text>
                  <Text style={s.metaText}>自动续费: {sub.autoRenew ? '已开启' : '已关闭'}</Text>
                </View>
                {(sub.status === 'active' || sub.status === 'trial') && (
                  <View style={s.cardActions}>
                    {sub.autoRenew && (
                      <TouchableOpacity style={s.actionBtn} onPress={() => handleCancelAutoRenew(sub)}>
                        <Text style={s.actionBtnText}>取消自动续费</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity style={s.cancelBtn} onPress={() => handleCancelSub(sub)}>
                      <Text style={s.cancelBtnText}>取消订阅</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  content: { padding: 16 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#86868B' },
  emptyHint: { fontSize: 13, color: '#AEAEB2', marginTop: 4 },
  goBtn: { marginTop: 16, backgroundColor: '#4F46E5', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 },
  goBtnText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  card: { backgroundColor: '#FFF', borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#F2F2F7' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardAgent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardAvatar: { fontSize: 20 },
  cardName: { fontSize: 16, fontWeight: '600', color: '#1D1D1F' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10 },
  statusText: { fontSize: 12, fontWeight: '500' },
  cardMeta: { gap: 4 },
  metaText: { fontSize: 13, color: '#86868B' },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: { backgroundColor: '#F2F2F7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  actionBtnText: { fontSize: 12, color: '#86868B' },
  cancelBtn: { borderWidth: 1, borderColor: '#EF4444', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  cancelBtnText: { fontSize: 12, color: '#EF4444' },
});
