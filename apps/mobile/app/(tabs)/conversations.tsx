import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient, useAuth } from '../providers';
import { useI18n } from '../../i18n';

interface ConversationItem {
  id: string;
  agentName: string;
  title: string;
  lastMessage: string;
  updatedAt: string;
}

export default function ConversationsScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    apiClient.getConversations()
      .then((data) => setConversations(
        data.map((c: any) => ({
          id: c.id, agentName: c.agentName || 'AI 老师',
          title: c.title, lastMessage: c.lastMessage || '',
          updatedAt: c.updatedAt?.slice(5, 16) || '',
        }))
      ))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const renderItem = ({ item }: { item: ConversationItem }) => (
    <TouchableOpacity style={s.item} activeOpacity={0.7} onPress={() => router.push(`/chat/${item.id}?mode=resume`)}>
      <View style={s.avatar}>
        <Text style={s.avatarText}>💬</Text>
      </View>
      <View style={s.content}>
        <View style={s.topRow}>
          <Text style={s.name}>{item.agentName}</Text>
          <Text style={s.time}>{item.updatedAt}</Text>
        </View>
        <Text style={s.lastMsg} numberOfLines={1}>{item.lastMessage || item.title}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.header}>
        <Text style={s.title}>{t('conversations.title')}</Text>
      </View>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={s.list}
        refreshing={loading}
        onRefresh={() => {
          setLoading(true);
          apiClient.getConversations()
            .then((data) => setConversations(
              data.map((c: any) => ({
                id: c.id, agentName: c.agentName || 'AI 老师',
                title: c.title, lastMessage: c.lastMessage || '',
                updatedAt: c.updatedAt?.slice(5, 16) || '',
              }))
            ))
            .catch(() => {})
            .finally(() => setLoading(false));
        }}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyText}>{loading ? t('conversations.loading') : t('conversations.empty')}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  title: { fontSize: 24, fontWeight: '700', color: '#1D1D1F' },
  list: { paddingHorizontal: 12 },
  item: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 14,
    padding: 14, marginBottom: 8, borderWidth: 1, borderColor: '#F2F2F7',
  },
  avatar: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: '#EEF2FF',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 20 },
  content: { flex: 1, marginLeft: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '600', color: '#1D1D1F' },
  time: { fontSize: 12, color: '#AEAEB2' },
  lastMsg: { fontSize: 13, color: '#86868B', marginTop: 3 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  emptyText: { fontSize: 14, color: '#AEAEB2' },
});
