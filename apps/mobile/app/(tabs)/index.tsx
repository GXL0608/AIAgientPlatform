import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

const SHORTCUTS = [
  { icon: '📖', title: '英语学习', desc: '和 AI 老师对话练习', agentId: 'junior-english' },
  { icon: '📝', title: '做题练习', desc: '真题模拟，AI 批改', agentId: 'senior-english' },
  { icon: '✍️', title: '作文批改', desc: '提交作文，获取点评', agentId: 'college-english' },
  { icon: '🎤', title: '口语对话', desc: '模拟真实场景', agentId: 'toefl-english' },
];

export default function HomeScreen() {
  const router = useRouter();
  const [input, setInput] = useState('');

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    router.push(`/chat/new`);
  };

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.content}>
        {/* 居中欢迎区 */}
        <View style={s.center}>
          <View style={s.logo}>
            <Text style={s.logoText}>E</Text>
          </View>
          <Text style={s.greeting}>你好，今天想学什么？</Text>
          <Text style={s.subtitle}>选择 AI 老师开始学习，或直接提问</Text>

          {/* 快捷功能 */}
          <View style={s.shortcuts}>
            {SHORTCUTS.map((item) => (
              <TouchableOpacity
                key={item.title}
                style={s.shortcutCard}
                activeOpacity={0.7}
                onPress={() => router.push(`/chat/${item.agentId}`)}
              >
                <Text style={s.shortcutIcon}>{item.icon}</Text>
                <View style={s.shortcutInfo}>
                  <Text style={s.shortcutTitle}>{item.title}</Text>
                  <Text style={s.shortcutDesc}>{item.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 底部输入框 */}
        <View style={s.inputArea}>
          <View style={s.inputWrapper}>
            <TextInput
              style={s.input}
              value={input}
              onChangeText={setInput}
              placeholder="输入你想问的问题..."
              placeholderTextColor="#AEAEB2"
              multiline
              returnKeyType="send"
              onSubmitEditing={handleSend}
            />
            <TouchableOpacity
              style={[s.sendBtn, !input.trim() && s.sendBtnDisabled]}
              onPress={handleSend}
              disabled={!input.trim()}
            >
              <Text style={s.sendBtnText}>↑</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  content: { flex: 1, justifyContent: 'space-between' },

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

  inputArea: { paddingHorizontal: 16, paddingBottom: 8 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'flex-end',
    backgroundColor: '#FFF', borderRadius: 16,
    borderWidth: 1, borderColor: '#E8E8ED',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  input: {
    flex: 1, fontSize: 15, color: '#1D1D1F',
    minHeight: 22, maxHeight: 100, lineHeight: 20, paddingVertical: 0,
  },
  sendBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#4F46E5', justifyContent: 'center', alignItems: 'center',
    marginLeft: 8,
  },
  sendBtnDisabled: { backgroundColor: '#D1D5DB' },
  sendBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
