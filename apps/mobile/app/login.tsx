import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient, authStore, settingsStore } from './providers';

type LoginMethod = 'phone' | 'password';

export default function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('password');
  // phone login
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  // password login
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  // common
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

  const canSubmit = loginMethod === 'phone'
    ? phone.trim() && code.trim() && !loading
    : username.trim() && password.trim() && !loading;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    try {
      let result;
      if (loginMethod === 'phone') {
        result = mode === 'login'
          ? await apiClient.loginByPhone(phone, code)
          : await apiClient.register(phone, code, nickname || undefined);
      } else {
        result = mode === 'login'
          ? await apiClient.loginByPassword(username, password)
          : await apiClient.registerByPassword(username, password, nickname || undefined);
      }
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

          {/* 登录方式切换 */}
          <View style={s.methodTabs}>
            <TouchableOpacity
              style={[s.methodTab, loginMethod === 'password' && s.methodTabActive]}
              onPress={() => setLoginMethod('password')}
            >
              <Text style={[s.methodTabText, loginMethod === 'password' && s.methodTabTextActive]}>账号密码</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.methodTab, loginMethod === 'phone' && s.methodTabActive]}
              onPress={() => setLoginMethod('phone')}
            >
              <Text style={[s.methodTabText, loginMethod === 'phone' && s.methodTabTextActive]}>短信验证码</Text>
            </TouchableOpacity>
          </View>

          {loginMethod === 'password' ? (
            <>
              <View style={s.field}>
                <Text style={s.label}>用户名</Text>
                <TextInput
                  style={s.input}
                  placeholder="请输入用户名"
                  placeholderTextColor="#AEAEB2"
                  maxLength={32}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  returnKeyType="next"
                />
              </View>
              <View style={s.field}>
                <Text style={s.label}>密码</Text>
                <TextInput
                  style={s.input}
                  placeholder="请输入密码"
                  placeholderTextColor="#AEAEB2"
                  maxLength={64}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                />
              </View>
            </>
          ) : (
            <>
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
              <View style={s.field}>
                <Text style={s.label}>验证码</Text>
                <View style={s.codeRow}>
                  <TextInput
                    ref={codeRef}
                    style={[s.input, s.codeInput]}
                    placeholder="测试码：123456"
                    placeholderTextColor="#AEAEB2"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={code}
                    onChangeText={setCode}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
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
            </>
          )}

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
            style={[s.submitBtn, !canSubmit && s.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={!canSubmit}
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

  header: { alignItems: 'center', marginBottom: 24 },
  methodTabs: {
    flexDirection: 'row', backgroundColor: '#F2F2F7', borderRadius: 8,
    padding: 3, marginBottom: 20,
  },
  methodTab: {
    flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6,
  },
  methodTabActive: { backgroundColor: '#FFF' },
  methodTabText: { fontSize: 13, fontWeight: '500', color: '#86868B' },
  methodTabTextActive: { color: '#1D1D1F' },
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
