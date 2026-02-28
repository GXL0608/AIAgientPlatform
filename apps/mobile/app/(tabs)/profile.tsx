import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient, useAuth, useSettings, authStore, settingsStore } from '../providers';

const THEME_OPTIONS = [
  { label: '跟随系统', value: 'system' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
];
const FONT_OPTIONS = [
  { label: '小', value: 'small' },
  { label: '中', value: 'medium' },
  { label: '大', value: 'large' },
];
const LANG_OPTIONS = [
  { label: '简体中文', value: 'zh-CN' },
  { label: 'English', value: 'en' },
];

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
  const [editingNickname, setEditingNickname] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [savingNickname, setSavingNickname] = useState(false);
  const [subCount, setSubCount] = useState(0);

  useEffect(() => {
    apiClient.getMySubscriptions()
      .then((subs) => setSubCount(subs.length))
      .catch(() => {});
  }, []);

  const persistSetting = (key: string, value: any) => {
    settingsStore.getState().updateSetting(key as any, value);
    const updated = { ...settingsStore.getState().settings };
    AsyncStorage.setItem('settings', JSON.stringify(updated));
    apiClient.updateSettings({ [key]: value }).catch(() => {});
  };

  const handleToggle = (key: string) => {
    persistSetting(key, !(settings as any)[key]);
  };

  const handleAction = async (key: string) => {
    if (key === 'clearHistory') {
      Alert.alert('确认', '确定清除所有对话记录？此操作不可恢复。', [
        { text: '取消', style: 'cancel' },
        { text: '确定', style: 'destructive', onPress: async () => {
          try {
            await apiClient.clearConversations();
            Alert.alert('提示', '对话记录已清除');
          } catch {
            Alert.alert('提示', '清除失败，请重试');
          }
        }},
      ]);
    } else if (key === 'clearCache') {
      Alert.alert('确认', '确定清除本地缓存？', [
        { text: '取消', style: 'cancel' },
        { text: '确定', onPress: async () => {
          try {
            const token = await AsyncStorage.getItem('token');
            const user = await AsyncStorage.getItem('user');
            await AsyncStorage.clear();
            if (token) await AsyncStorage.setItem('token', token);
            if (user) await AsyncStorage.setItem('user', user);
            Alert.alert('提示', '缓存已清除');
          } catch {
            Alert.alert('提示', '清除失败');
          }
        }},
      ]);
    } else if (key === 'feedback') {
      Alert.alert('意见反馈', '请发送邮件至 support@example.com');
    } else if (key === 'privacy') {
      Alert.alert('隐私政策', '我们重视您的隐私，详情请访问平台官网查看完整隐私政策。');
    }
  };

  const handleSaveNickname = async () => {
    if (!nickname.trim() || nickname === user?.nickname) {
      setEditingNickname(false);
      return;
    }
    setSavingNickname(true);
    try {
      const updated = await apiClient.updateProfile({ nickname: nickname.trim() });
      const token = await AsyncStorage.getItem('token');
      authStore.getState().setAuth(token || '', updated);
      await AsyncStorage.setItem('user', JSON.stringify(updated));
    } catch {}
    setSavingNickname(false);
    setEditingNickname(false);
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('settings');
    apiClient.clearToken();
    authStore.getState().clearAuth();
    router.replace('/login');
  };

  const renderSelect = (label: string, options: { label: string; value: string }[], settingKey: string) => {
    const current = (settings as any)[settingKey] || options[0].value;
    return (
      <View style={st.selectRow}>
        <Text style={st.settingLabel}>{label}</Text>
        <View style={st.selectOptions}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[st.selectChip, current === opt.value && st.selectChipActive]}
              onPress={() => persistSetting(settingKey, opt.value)}
            >
              <Text style={[st.selectChipText, current === opt.value && st.selectChipTextActive]}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={st.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* 用户信息 + 昵称编辑 */}
        <View style={st.userSection}>
          <View style={st.avatar}>
            <Text style={st.avatarText}>{user?.nickname?.[0] || 'U'}</Text>
          </View>
          <View style={st.userInfo}>
            {editingNickname ? (
              <View style={st.nicknameEditRow}>
                <TextInput
                  style={st.nicknameInput}
                  value={nickname}
                  onChangeText={setNickname}
                  maxLength={20}
                  autoFocus
                />
                <TouchableOpacity onPress={handleSaveNickname} disabled={savingNickname}>
                  <Text style={st.nicknameSave}>{savingNickname ? '...' : '保存'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setEditingNickname(false); setNickname(user?.nickname || ''); }}>
                  <Text style={st.nicknameCancel}>取消</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity onPress={() => setEditingNickname(true)} style={st.nicknameRow}>
                <Text style={st.userName}>{user?.nickname || '用户'}</Text>
                <Text style={st.editIcon}>✏️</Text>
              </TouchableOpacity>
            )}
            <View style={st.planBadge}>
              <Text style={st.planText}>{subCount > 0 ? `${subCount} 个订阅` : '免费版'}</Text>
            </View>
          </View>
        </View>

        {/* 外观设置 */}
        <View style={st.section}>
          <Text style={st.sectionTitle}>外观</Text>
          <View style={st.sectionCard}>
            {renderSelect('主题', THEME_OPTIONS, 'theme')}
            <View style={st.settingItemBorder} />
            {renderSelect('字体大小', FONT_OPTIONS, 'fontSize')}
            <View style={st.settingItemBorder} />
            {renderSelect('语言', LANG_OPTIONS, 'language')}
          </View>
        </View>

        {/* 订阅与订单 */}
        <View style={st.section}>
          <Text style={st.sectionTitle}>订阅与订单</Text>
          <View style={st.sectionCard}>
            <TouchableOpacity style={st.settingItem} onPress={() => router.push('/subscriptions' as any)}>
              <View style={st.settingInfo}>
                <Text style={st.settingLabel}>我的订阅</Text>
                <Text style={st.settingDesc}>查看和管理订阅</Text>
              </View>
              <Text style={st.arrow}>›</Text>
            </TouchableOpacity>
            <View style={st.settingItemBorder} />
            <TouchableOpacity style={st.settingItem} onPress={() => router.push('/orders' as any)}>
              <View style={st.settingInfo}>
                <Text style={st.settingLabel}>订单记录</Text>
                <Text style={st.settingDesc}>查看支付历史</Text>
              </View>
              <Text style={st.arrow}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 功能/通知/数据/关于 */}
        {SETTING_SECTIONS.map((section) => (
          <View key={section.title} style={st.section}>
            <Text style={st.sectionTitle}>{section.title}</Text>
            <View style={st.sectionCard}>
              {section.items.map((item, i) => (
                <TouchableOpacity
                  key={item.key}
                  style={[st.settingItem, i < section.items.length - 1 && st.settingItemBorderWrap]}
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
  nicknameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editIcon: { fontSize: 14 },
  nicknameEditRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nicknameInput: {
    flex: 1, fontSize: 16, color: '#1D1D1F', borderBottomWidth: 1,
    borderBottomColor: '#4F46E5', paddingVertical: 2,
  },
  nicknameSave: { fontSize: 14, color: '#4F46E5', fontWeight: '600' },
  nicknameCancel: { fontSize: 14, color: '#86868B' },
  planBadge: { alignSelf: 'flex-start', marginTop: 4, backgroundColor: '#F2F2F7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  planText: { fontSize: 12, color: '#86868B' },
  section: { marginTop: 20, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#86868B', marginBottom: 8, paddingLeft: 4 },
  sectionCard: { backgroundColor: '#FFF', borderRadius: 14, borderWidth: 1, borderColor: '#F2F2F7', overflow: 'hidden' },
  settingItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  settingItemBorder: { height: 1, backgroundColor: '#F2F2F7', marginHorizontal: 16 },
  settingItemBorderWrap: { borderBottomWidth: 1, borderBottomColor: '#F2F2F7' },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 15, fontWeight: '500', color: '#1D1D1F' },
  settingDesc: { fontSize: 12, color: '#AEAEB2', marginTop: 1 },
  arrow: { fontSize: 22, color: '#D1D5DB' },
  selectRow: { paddingHorizontal: 16, paddingVertical: 12 },
  selectOptions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  selectChip: {
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14,
    backgroundColor: '#F2F2F7',
  },
  selectChipActive: { backgroundColor: '#4F46E5' },
  selectChipText: { fontSize: 13, color: '#86868B' },
  selectChipTextActive: { color: '#FFF' },
  logoutBtn: { marginTop: 24, marginHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: '#EF4444', paddingVertical: 14, alignItems: 'center' },
  logoutText: { fontSize: 15, fontWeight: '500', color: '#EF4444' },
});
