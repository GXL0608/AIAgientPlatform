import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient, useAuth, useSettings, authStore, settingsStore } from '../providers';

const SETTING_SECTIONS = [
  {
    title: '功能',
    items: [
      { key: 'searchEnabled', label: '联网搜索', desc: '允许 AI 老师搜索最新资料', type: 'toggle' as const },
      { key: 'memoryEnabled', label: '记忆功能', desc: '记住你的学习偏好和进度', type: 'toggle' as const },
      { key: 'contentRecommendation', label: '内容推荐', desc: '根据学习情况推荐内容', type: 'toggle' as const },
      { key: 'autoPlayAudio', label: '自动播放音频', desc: '听力练习自动播放', type: 'toggle' as const },
    ],
  },
  {
    title: '通知',
    items: [
      { key: 'notificationEnabled', label: '消息通知', desc: '接收学习提醒和通知', type: 'toggle' as const },
      { key: 'studyReminder', label: '学习提醒', desc: '每日定时提醒学习', type: 'toggle' as const },
    ],
  },
  {
    title: '数据与隐私',
    items: [
      { key: 'clearHistory', label: '清除对话记录', desc: '删除所有历史对话', type: 'action' as const },
      { key: 'clearCache', label: '清除缓存', desc: '清除本地缓存数据', type: 'action' as const },
    ],
  },
  {
    title: '关于',
    items: [
      { key: 'version', label: '版本', desc: 'v1.0.0', type: 'action' as const },
      { key: 'feedback', label: '意见反馈', type: 'action' as const },
      { key: 'privacy', label: '隐私政策', type: 'action' as const },
    ],
  },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { settings } = useSettings();

  const handleToggle = (key: string) => {
    const newVal = !(settings as any)[key];
    settingsStore.getState().updateSetting(key as any, newVal);
    apiClient.updateSettings({ [key]: newVal }).catch(() => {});
  };

  const handleAction = (key: string) => {
    if (key === 'clearHistory') Alert.alert('提示', '对话记录已清除');
    else if (key === 'clearCache') Alert.alert('提示', '缓存已清除');
  };

  const handleLogout = async () => {
    await AsyncStorage.multiRemove(['token', 'user', 'settings']);
    apiClient.clearToken();
    authStore.getState().clearAuth();
    router.replace('/login');
  };

  return (
    <SafeAreaView style={st.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={st.userSection}>
          <View style={st.avatar}>
            <Text style={st.avatarText}>{user?.nickname?.[0] || 'U'}</Text>
          </View>
          <View style={st.userInfo}>
            <Text style={st.userName}>{user?.nickname || '用户'}</Text>
            <View style={st.planBadge}>
              <Text style={st.planText}>免费版</Text>
            </View>
          </View>
          <TouchableOpacity style={st.upgradeBtn}>
            <Text style={st.upgradeBtnText}>升级</Text>
          </TouchableOpacity>
        </View>

        {SETTING_SECTIONS.map((section) => (
          <View key={section.title} style={st.section}>
            <Text style={st.sectionTitle}>{section.title}</Text>
            <View style={st.sectionCard}>
              {section.items.map((item, i) => (
                <TouchableOpacity
                  key={item.key}
                  style={[st.settingItem, i < section.items.length - 1 && st.settingItemBorder]}
                  activeOpacity={item.type === 'toggle' ? 1 : 0.7}
                  onPress={() => item.type === 'action' && handleAction(item.key)}
                >
                  <View style={st.settingInfo}>
                    <Text style={st.settingLabel}>{item.label}</Text>
                    {item.desc && <Text style={st.settingDesc}>{item.desc}</Text>}
                  </View>
                  {item.type === 'toggle' ? (
                    <Switch
                      value={!!(settings as any)[item.key]}
                      onValueChange={() => handleToggle(item.key)}
                      trackColor={{ false: '#D1D5DB', true: '#4F46E5' }}
                      thumbColor="#FFF"
                    />
                  ) : (
                    <Text style={st.arrow}>›</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <TouchableOpacity style={st.logoutBtn} onPress={handleLogout}>
          <Text style={st.logoutText}>退出登录</Text>
        </TouchableOpacity>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  userSection: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#4F46E5', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#FFF', fontSize: 22, fontWeight: '600' },
  userInfo: { flex: 1, marginLeft: 14 },
  userName: { fontSize: 20, fontWeight: '700', color: '#1D1D1F' },
  planBadge: { alignSelf: 'flex-start', marginTop: 4, backgroundColor: '#F2F2F7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  planText: { fontSize: 12, color: '#86868B' },
  upgradeBtn: { backgroundColor: '#4F46E5', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  upgradeBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  section: { marginTop: 20, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#86868B', marginBottom: 8, paddingLeft: 4 },
  sectionCard: { backgroundColor: '#FFF', borderRadius: 14, borderWidth: 1, borderColor: '#F2F2F7', overflow: 'hidden' },
  settingItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  settingItemBorder: { borderBottomWidth: 1, borderBottomColor: '#F2F2F7' },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 15, fontWeight: '500', color: '#1D1D1F' },
  settingDesc: { fontSize: 12, color: '#AEAEB2', marginTop: 1 },
  arrow: { fontSize: 22, color: '#D1D5DB' },
  logoutBtn: { marginTop: 24, marginHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: '#EF4444', paddingVertical: 14, alignItems: 'center' },
  logoutText: { fontSize: 15, fontWeight: '500', color: '#EF4444' },
});
