import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, FlatList, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { apiClient } from '../providers';

const STAGE_COLORS: Record<string, string> = {
  primary: '#10B981', junior_high: '#4F46E5', senior_high: '#F59E0B',
  college: '#8B5CF6', abroad: '#EC4899',
};

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const agentId = id ?? '';

  const [agentName, setAgentName] = useState('AI 老师');
  const [agentData, setAgentData] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const initRef = useRef(false);

  const visual = { icon: agentData?.avatar || '🤖', color: STAGE_COLORS[agentData?.stage] || '#4F46E5' };

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    (async () => {
      try {
        const agent = await apiClient.getAgent(agentId);
        setAgentName(agent.name);
        setAgentData(agent);

        // 查找已有对话或创建新对话
        const existing = await apiClient.findActiveConversation(agentId);
        if (existing) {
          setConversationId(existing.id);
          const history = await apiClient.getMessages(existing.id);
          if (history && history.length > 0) {
            setMessages(history.map((m: any) => ({ id: m.id, role: m.role, content: m.content })));
          } else {
            setMessages([{ id: 'welcome', role: 'assistant', content: agent.welcomeMessage || `你好！我是${agent.name}。` }]);
          }
        } else {
          const conv = await apiClient.createConversation(agentId, `与${agent.name}的对话`);
          setConversationId(conv.id);
          setMessages([{
            id: 'welcome', role: 'assistant',
            content: agent.welcomeMessage || `你好！我是你的${agent.name}。今天想学什么？\n\n• 和我对话练习\n• 让我出题测试\n• 问我任何问题\n\n随时开始吧！`,
          }]);
        }
      } catch {
        setMessages([{ id: 'err', role: 'assistant', content: '加载失败，请返回重试。' }]);
      }
    })();
  }, [agentId]);

  useEffect(() => {
    if (messages.length > 1) flatListRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isStreaming || !conversationId) return;
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);
    const aiMsg: ChatMessage = { id: `a_${Date.now()}`, role: 'assistant', content: '' };
    setMessages((prev) => [...prev, aiMsg]);
    try {
      // React Native 不支持 ReadableStream，使用 XMLHttpRequest 实现流式读取
      await new Promise<void>((resolve, reject) => {
        let full = '';
        let lastIndex = 0;
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${apiClient['baseUrl']}/api/chat/stream`);
        xhr.setRequestHeader('Content-Type', 'application/json');
        const token = apiClient['token'];
        if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.onprogress = () => {
          const newText = xhr.responseText.substring(lastIndex);
          lastIndex = xhr.responseText.length;
          const lines = newText.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            try {
              full += JSON.parse(data).content;
              setMessages((prev) => {
                const u = [...prev];
                u[u.length - 1] = { ...u[u.length - 1], content: full };
                return u;
              });
            } catch {}
          }
        };
        xhr.onload = () => resolve();
        xhr.onerror = () => reject(new Error('网络错误'));
        xhr.send(JSON.stringify({ conversationId, content: text, agentId }));
      });
    } catch {
      setMessages((prev) => {
        const u = [...prev];
        u[u.length - 1] = { ...u[u.length - 1], content: '回复失败，请重试。' };
        return u;
      });
    }
    setIsStreaming(false);
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[s.msgRow, isUser ? s.msgRowRight : s.msgRowLeft]}>
        {!isUser && (
          <View style={[s.aiAvatar, { backgroundColor: visual.color }]}>
            <Text style={s.aiAvatarText}>{visual.icon}</Text>
          </View>
        )}
        <View style={[s.bubble, isUser ? s.userBubble : s.aiBubble]}>
          <Text style={[s.msgText, isUser ? s.userText : s.aiText]}>{item.content}</Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ headerShown: true, title: agentName, headerStyle: { backgroundColor: '#FFF' }, headerTitleStyle: { fontSize: 16, fontWeight: '600', color: '#1D1D1F' }, headerShadowVisible: false, headerBackTitle: '返回' }} />
      <FlatList ref={flatListRef} data={messages} keyExtractor={(item) => item.id} renderItem={renderMessage} contentContainerStyle={s.messageList} onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })} />
      <View style={s.inputArea}>
        <View style={s.inputWrapper}>
          <TextInput style={s.input} value={input} onChangeText={setInput} placeholder={`向${agentName}提问...`} placeholderTextColor="#AEAEB2" multiline maxLength={2000} />
          <TouchableOpacity style={[s.sendBtn, (!input.trim() || isStreaming) && s.sendBtnDisabled]} onPress={sendMessage} disabled={!input.trim() || isStreaming}>
            <Text style={s.sendBtnText}>↑</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  messageList: { paddingVertical: 12, paddingHorizontal: 4 },
  msgRow: { marginVertical: 4, marginHorizontal: 12, flexDirection: 'row' },
  msgRowRight: { justifyContent: 'flex-end' },
  msgRowLeft: { justifyContent: 'flex-start' },
  aiAvatar: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 8, marginTop: 2 },
  aiAvatarText: { fontSize: 16 },
  bubble: { maxWidth: '75%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  userBubble: { backgroundColor: '#4F46E5', borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: '#FFF', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#F2F2F7' },
  msgText: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFF' },
  aiText: { color: '#1D1D1F' },
  inputArea: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#FFF', borderTopWidth: 0.5, borderTopColor: '#E8E8ED' },
  inputWrapper: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#F5F5F7', borderRadius: 16, borderWidth: 1, borderColor: '#E8E8ED', paddingHorizontal: 14, paddingVertical: 8 },
  input: { flex: 1, fontSize: 15, color: '#1D1D1F', minHeight: 22, maxHeight: 100, lineHeight: 20, paddingVertical: 0 },
  sendBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#4F46E5', justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  sendBtnDisabled: { backgroundColor: '#D1D5DB' },
  sendBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
