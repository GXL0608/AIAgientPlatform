import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient, useAgents, agentsStore } from '../providers';
import PricingModal from '../../components/PricingModal';
import { useI18n } from '../../i18n';

const STAGE_COLORS: Record<string, string> = {
  primary: '#10B981', junior_high: '#4F46E5', senior_high: '#F59E0B',
  college: '#8B5CF6', abroad: '#EC4899',
};

const STAGE_TABS: { key: string; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'primary', label: '小学' },
  { key: 'junior_high', label: '初中' },
  { key: 'senior_high', label: '高中' },
  { key: 'college', label: '大学' },
  { key: 'abroad', label: '留学' },
];

export default function DiscoverScreen() {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [activeStage, setActiveStage] = useState('all');
  const [loading, setLoading] = useState(true);
  const [pricingData, setPricingData] = useState<any>(null);
  const { agents, subscribedIds } = useAgents();
  const router = useRouter();

  useEffect(() => {
    Promise.all([
      apiClient.getAgents().then((d) => agentsStore.getState().setAgents(d)),
      apiClient.getSubscribedAgents()
        .then((d) => agentsStore.getState().setSubscribedIds(d.map((a) => a.id)))
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const handleSubscribe = async (agentId: string) => {
    const isSubbed = subscribedIds.has(agentId);
    if (isSubbed) {
      agentsStore.getState().removeSubscription(agentId);
      try {
        await apiClient.unsubscribeAgent(agentId);
      } catch {
        agentsStore.getState().addSubscription(agentId);
      }
    } else {
      try {
        const pricing = await apiClient.getAgentPricing(agentId);
        if (pricing && pricing.pricingType === 'paid') {
          setPricingData(pricing);
          return;
        }
      } catch {}
      agentsStore.getState().addSubscription(agentId);
      try {
        await apiClient.subscribeAgent(agentId);
      } catch {
        agentsStore.getState().removeSubscription(agentId);
      }
    }
  };

  const filtered = agents.filter((a) => {
    if (activeStage !== 'all' && a.stage !== activeStage) return false;
    if (search && !a.name.includes(search) && !a.teachingStyle.includes(search)) return false;
    return true;
  });

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.header}>
        <Text style={s.title}>{t('discover.title')}</Text>
        <Text style={s.subtitle}>{t('discover.subtitle')}</Text>
      </View>
      <View style={s.searchBar}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput style={s.searchInput} placeholder={t('discover.search')} placeholderTextColor="#AEAEB2" value={search} onChangeText={setSearch} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.stageTabs} contentContainerStyle={s.stageTabsContent}>
        {STAGE_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[s.stageTab, activeStage === tab.key && s.stageTabActive]}
            onPress={() => setActiveStage(tab.key)}
          >
            <Text style={[s.stageTabText, activeStage === tab.key && s.stageTabTextActive]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {loading ? (
        <View style={s.empty}><Text style={s.emptyText}>{t('discover.loading')}</Text></View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.grid}>
          {filtered.map((agent) => {
            const v = { icon: agent.avatar || '🤖', color: STAGE_COLORS[agent.stage] || '#6366F1' };
            const isSubbed = subscribedIds.has(agent.id);
            return (
              <TouchableOpacity key={agent.id} style={s.card} activeOpacity={0.7} onPress={() => router.push(`/chat/${agent.id}`)}>
                <View style={[s.cardIcon, { backgroundColor: v.color }]}>
                  <Text style={s.cardIconText}>{v.icon}</Text>
                </View>
                <View style={s.cardInfo}>
                  <Text style={s.cardName}>{agent.name}</Text>
                  <Text style={s.cardDesc}>{agent.teachingStyle}</Text>
                </View>
                <TouchableOpacity
                  style={[s.subBtn, isSubbed && s.subBtnActive]}
                  onPress={() => handleSubscribe(agent.id)}
                >
                  <Text style={[s.subBtnText, isSubbed && s.subBtnTextActive]}>
                    {isSubbed ? '已订阅' : '订阅'}
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
      <PricingModal
        pricing={pricingData}
        visible={!!pricingData}
        onClose={() => setPricingData(null)}
        onSuccess={() => {
          if (pricingData) agentsStore.getState().addSubscription(pricingData.agentId);
          setPricingData(null);
        }}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  title: { fontSize: 24, fontWeight: '700', color: '#1D1D1F' },
  subtitle: { fontSize: 14, color: '#86868B', marginTop: 4 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 16,
    backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#E8E8ED',
    paddingHorizontal: 12, height: 42,
  },
  searchIcon: { fontSize: 14, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#1D1D1F' },
  stageTabs: { maxHeight: 40, marginHorizontal: 12, marginTop: 12 },
  stageTabsContent: { gap: 8, paddingHorizontal: 4 },
  stageTab: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16,
    backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E8E8ED',
  },
  stageTabActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  stageTabText: { fontSize: 13, color: '#86868B', fontWeight: '500' },
  stageTabTextActive: { color: '#FFF' },
  grid: { padding: 12, paddingTop: 16 },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 14,
    padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#F2F2F7',
  },
  cardIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cardIconText: { fontSize: 20 },
  cardInfo: { flex: 1, marginLeft: 12 },
  cardName: { fontSize: 15, fontWeight: '600', color: '#1D1D1F' },
  cardDesc: { fontSize: 12, color: '#86868B', marginTop: 2 },
  subBtn: {
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12,
    backgroundColor: '#4F46E5', marginLeft: 8,
  },
  subBtnActive: { backgroundColor: '#F2F2F7' },
  subBtnText: { fontSize: 12, color: '#FFF', fontWeight: '500' },
  subBtnTextActive: { color: '#86868B' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  emptyText: { fontSize: 14, color: '#AEAEB2' },
});
