import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient, useAuth, agentsStore, useAgents } from '../providers';

export default function HomeScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { agents, subscribedIds } = useAgents();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([
      apiClient.getAgents().then((data) => agentsStore.getState().setAgents(data)),
      apiClient.getSubscribedAgents()
        .then((data) => agentsStore.getState().setSubscribedIds(data.map((a) => a.id)))
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [isAuthenticated]);

  const subscribedAgents = agents.filter((a) => subscribedIds.has(a.id)).slice(0, 4);

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.center}>
          <View style={s.logo}>
            <Text style={s.logoText}>E</Text>
          </View>
          <Text style={s.greeting}>你好，今天想学什么？</Text>
          <Text style={s.subtitle}>选择 AI 老师开始学习</Text>

          {loading ? (
            <Text style={{ color: '#AEAEB2', marginTop: 20 }}>加载中...</Text>
          ) : subscribedAgents.length > 0 ? (
            <View style={s.shortcuts}>
              {subscribedAgents.map((agent) => (
                <TouchableOpacity
                  key={agent.id}
                  style={s.shortcutCard}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/chat/${agent.id}`)}
                >
                  <Text style={s.shortcutIcon}>{agent.avatar || '🤖'}</Text>
                  <View style={s.shortcutInfo}>
                    <Text style={s.shortcutTitle}>{agent.name}</Text>
                    <Text style={s.shortcutDesc} numberOfLines={1}>{agent.description || agent.teachingStyle || ''}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={s.emptyHint}>
              <Text style={s.emptyText}>还没有订阅智能体</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/discover')}>
                <Text style={s.goStoreLink}>去广场看看 →</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  logo: {
    width: 48, height: 48, borderRadius: 12,
    backgroundColor: '#4F46E5', justifyContent: 'center', alignItems: 'center',
    marginBottom: 20,
  },
  logoText: { color: '#FFF', fontSize: 22, fontWeight: '700' },
  greeting: { fontSize: 24, fontWeight: '600', color: '#1D1D1F', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#86868B', marginBottom: 28 },
  shortcuts: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'center', gap: 10, width: '100%', maxWidth: 400,
  },
  shortcutCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    width: '47%', backgroundColor: '#FFF',
    borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: '#F2F2F7',
  },
  shortcutIcon: { fontSize: 22 },
  shortcutInfo: { flex: 1 },
  shortcutTitle: { fontSize: 13, fontWeight: '600', color: '#1D1D1F' },
  shortcutDesc: { fontSize: 11, color: '#AEAEB2', marginTop: 1 },
  emptyHint: { alignItems: 'center', marginTop: 20 },
  emptyText: { fontSize: 14, color: '#AEAEB2', marginBottom: 8 },
  goStoreLink: { fontSize: 14, color: '#4F46E5', fontWeight: '500' },
});
