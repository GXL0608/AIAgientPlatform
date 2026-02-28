import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
} from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient, useAgents, agentsStore } from '../providers';

const STAGE_COLORS: Record<string, string> = {
  primary: '#10B981', junior_high: '#4F46E5', senior_high: '#F59E0B',
  college: '#8B5CF6', abroad: '#EC4899',
};

export default function AgentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { subscribedIds } = useAgents();
  const [agent, setAgent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);

  const isSubscribed = subscribedIds.has(id || '');

  useEffect(() => {
    if (!id) return;
    apiClient.getAgent(id)
      .then(setAgent)
      .catch(() => Alert.alert('错误', '加载失败'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubscribe = async () => {
    if (!id) return;
    setSubscribing(true);
    try {
      await apiClient.subscribeAgent(id);
      agentsStore.getState().addSubscription(id);
    } catch (e: any) {
      Alert.alert('提示', e.message || '订阅失败');
    }
    setSubscribing(false);
  };

  const handleChat = () => {
    router.push(`/chat/${id}`);
  };

  if (loading) {
    return (
      <SafeAreaView style={s.container}>
        <Stack.Screen options={{ headerShown: true, title: '老师详情', headerBackTitle: '返回' }} />
        <View style={s.center}><Text style={s.loadingText}>加载中...</Text></View>
      </SafeAreaView>
    );
  }

  if (!agent) {
    return (
      <SafeAreaView style={s.container}>
        <Stack.Screen options={{ headerShown: true, title: '老师详情', headerBackTitle: '返回' }} />
        <View style={s.center}><Text style={s.loadingText}>智能体不存在</Text></View>
      </SafeAreaView>
    );
  }

  const color = STAGE_COLORS[agent.stage] || '#4F46E5';

  return (
    <SafeAreaView style={s.container} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: agent.name, headerBackTitle: '返回' }} />
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <View style={[s.avatar, { backgroundColor: color }]}>
            <Text style={s.avatarText}>{agent.avatar || '🤖'}</Text>
          </View>
          <Text style={s.name}>{agent.name}</Text>
          {agent.teachingStyle ? <Text style={s.style}>{agent.teachingStyle}</Text> : null}
        </View>

        {agent.description ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>简介</Text>
            <Text style={s.desc}>{agent.description}</Text>
          </View>
        ) : null}

        {agent.welcomeMessage ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>欢迎语</Text>
            <Text style={s.desc}>{agent.welcomeMessage}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={s.footer}>
        {isSubscribed ? (
          <TouchableOpacity style={[s.btn, { backgroundColor: color }]} onPress={handleChat}>
            <Text style={s.btnText}>开始对话</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[s.btn, { backgroundColor: color }]} onPress={handleSubscribe} disabled={subscribing}>
            <Text style={s.btnText}>{subscribing ? '订阅中...' : '订阅'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 14, color: '#AEAEB2' },
  scroll: { padding: 20 },
  header: { alignItems: 'center', marginBottom: 24 },
  avatar: { width: 72, height: 72, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarText: { fontSize: 32 },
  name: { fontSize: 22, fontWeight: '700', color: '#1D1D1F', marginBottom: 4 },
  style: { fontSize: 14, color: '#86868B' },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#86868B', marginBottom: 8 },
  desc: { fontSize: 15, color: '#1D1D1F', lineHeight: 22 },
  footer: { padding: 16, borderTopWidth: 0.5, borderTopColor: '#E8E8ED', backgroundColor: '#FFF' },
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
