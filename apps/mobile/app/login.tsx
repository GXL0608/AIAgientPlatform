import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient, authStore, settingsStore } from './providers';

export default function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const codeRef = useRef<TextInput>(null);

  const sendCode = () => {
    if (!phone.trim() || countdown > 0) return;
    apiClient.sendCode(phone).catch(() => {});
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(timer); return 0; }
        return c - 1;
      });
    }, 1000);
    codeRef.current?.focus();
  };

  const handleSubmit = async () => {
    if (!phone.trim() || !code.trim() || loading) return;
    setLoading(true);
    try {
      const result = mode === 'login'
        ? await apiClient.loginByPhone(phone, code)
        : await apiClient.register(phone, code, nickname || undefined);
      await AsyncStorage.setItem('token', result.token);
      await AsyncStorage.setItem('user', JSON.stringify(result.user));
      await AsyncStorage.setItem('settings', JSON.stringify(result.settings));
      apiClient.setToken(result.token);
      authStore.getState().setAuth(result.token, result.user);
      settingsStore.getState().setSettings(result.settings);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('提示', e.message || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.header}>
            <Text style={s.logo}>🎓</Text>
            <Text style={s.title}>AI 教育平台</Text>
            <Text style={s.subtitle}>
              {mode === 'login' ? '登录你的账号' : '创建新账号'}
            </Text>
          </View>

          {/* 手机号 */}
          <View style={s.field}>
            <Text style={s.label}>手机号</Text>
            <TextInput
              style={s.input}
              placeholder="请输入手机号"
              placeholderTextColor="#AEAEB2"
              keyboardType="phone-pad"
              maxLength={11}
              value={phone}
              onChangeText={setPhone}
              returnKeyType="next"
              onSubmitEditing={() => codeRef.current?.focus()}
            />
          </View>

          {/* 验证码 */}
          <View style={s.field}>
            <Text style={s.label}>验证码</Text>
            <View style={s.codeRow}>
              <TextInput
                ref={codeRef}
                style={[s.input, s.codeInput]}
                placeholder="请输入验证码"
                placeholderTextColor="#AEAEB2"
                keyboardType="number-pad"
                maxLength={6}
                value={code}
                onChangeText={setCode}
              />
              <TouchableOpacity
                style={[s.codeBtn, (!phone.trim() || countdown > 0) && s.codeBtnDisabled]}
                onPress={sendCode}
                disabled={!phone.trim() || countdown > 0}
              >
                <Text style={s.codeBtnText}>
                  {countdown > 0 ? `${countdown}s` : '获取验证码'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 昵称（注册） */}
          {mode === 'register' && (
            <View style={s.field}>
              <Text style={s.label}>昵称</Text>
              <TextInput
                style={s.input}
                placeholder="给自己取个名字"
                placeholderTextColor="#AEAEB2"
                maxLength={20}
                value={nickname}
                onChangeText={setNickname}
              />
            </View>
          )}

          <TouchableOpacity
            style={[s.submitBtn, (!phone.trim() || !code.trim() || loading) && s.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={!phone.trim() || !code.trim() || loading}
          >
            <Text style={s.submitBtnText}>
              {loading ? '请稍候...' : mode === 'login' ? '登录' : '注册'}
            </Text>
          </TouchableOpacity>

          {/* 微信登录 */}
          <View style={s.divider}>
            <View style={s.dividerLine} />
            <Text style={s.dividerText}>其他登录方式</Text>
            <View style={s.dividerLine} />
          </View>

          <TouchableOpacity style={s.wechatBtn}>
            <Text style={s.wechatBtnText}>💬 微信登录</Text>
          </TouchableOpacity>

          {/* 切换 */}
          <View style={s.switchRow}>
            <Text style={s.switchText}>
              {mode === 'login' ? '还没有账号？' : '已有账号？'}
            </Text>
            <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
              <Text style={s.switchLink}>
                {mode === 'login' ? '立即注册' : '去登录'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },

  header: { alignItems: 'center', marginBottom: 32 },
  logo: { fontSize: 48, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: '700', color: '#1D1D1F' },
  subtitle: { fontSize: 14, color: '#86868B', marginTop: 4 },

  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '500', color: '#1D1D1F', marginBottom: 6 },
  input: {
    backgroundColor: '#FFF', borderRadius: 8, borderWidth: 1, borderColor: '#E8E8ED',
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#1D1D1F',
  },

  codeRow: { flexDirection: 'row', gap: 8 },
  codeInput: { flex: 1 },
  codeBtn: {
    paddingHorizontal: 16, justifyContent: 'center',
    borderRadius: 8, borderWidth: 1, borderColor: '#4F46E5',
  },
  codeBtnDisabled: { borderColor: '#D1D5DB' },
  codeBtnText: { fontSize: 13, color: '#4F46E5', fontWeight: '500' },

  submitBtn: {
    backgroundColor: '#4F46E5', borderRadius: 8,
    paddingVertical: 14, alignItems: 'center', marginTop: 8,
  },
  submitBtnDisabled: { backgroundColor: '#D1D5DB' },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },

  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#F2F2F7' },
  dividerText: { paddingHorizontal: 12, fontSize: 12, color: '#AEAEB2' },

  wechatBtn: {
    borderRadius: 8, borderWidth: 1, borderColor: '#E8E8ED',
    backgroundColor: '#FFF', paddingVertical: 12, alignItems: 'center',
  },
  wechatBtnText: { fontSize: 14, color: '#1D1D1F' },

  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { fontSize: 13, color: '#86868B' },
  switchLink: { fontSize: 13, color: '#4F46E5', fontWeight: '500' },
});
