import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import type { Message } from '@edu/types';

const AGENT_NAMES: Record<string, string> = {
  'primary-english': '小学英语老师',
  'junior-english': '初中英语老师',
  'senior-english': '高中英语老师',
  'college-english': '大学英语老师',
  'toefl-english': '托福/雅思老师',
};

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const agentName = AGENT_NAMES[id ?? ''] ?? 'AI 老师';

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      conversationId: id ?? '',
      role: 'assistant',
      contentType: 'text',
      content: `你好！我是你的${agentName}。今天想学什么？你可以：\n\n• 和我对话练习\n• 让我出题测试\n• 问我任何问题\n\n随时开始吧！`,
      createdAt: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const sendMessage = () => {
    const text = inputText.trim();
    if (!text || isStreaming) return;

    const userMsg: Message = {
      id: `user_${Date.now()}`,
      conversationId: id ?? '',
      role: 'user',
      contentType: 'text',
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsStreaming(true);

    // 模拟 AI 流式响应
    const aiMsg: Message = {
      id: `ai_${Date.now()}`,
      conversationId: id ?? '',
      role: 'assistant',
      contentType: 'text',
      content: '',
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, aiMsg]);

    const mockResponse = `这是一个模拟回复。在实际运行中，这里会通过 SSE 流式连接到后端 AI 服务，${agentName}会根据教材内容和你的学习进度给出个性化的回答。`;
    let charIndex = 0;

    const interval = setInterval(() => {
      if (charIndex < mockResponse.length) {
        charIndex++;
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') {
            updated[updated.length - 1] = {
              ...last,
              content: mockResponse.slice(0, charIndex),
            };
          }
          return updated;
        });
      } else {
        clearInterval(interval);
        setIsStreaming(false);
      }
    }, 30);
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === 'user';
    return (
      <View
        style={[
          styles.msgRow,
          isUser ? styles.msgRowRight : styles.msgRowLeft,
        ]}
      >
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Text style={styles.aiAvatarText}>{agentName.charAt(0)}</Text>
          </View>
        )}
        <View
          style={[
            styles.bubble,
            isUser ? styles.userBubble : styles.aiBubble,
          ]}
        >
          <Text
            style={[
              styles.msgText,
              isUser ? styles.userMsgText : styles.aiMsgText,
            ]}
          >
            {item.content}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <Stack.Screen options={{ title: agentName, headerShown: true }} />

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: true })
        }
      />

      {/* 输入栏 */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="输入消息..."
          placeholderTextColor="#9CA3AF"
          multiline
          maxLength={2000}
          returnKeyType="send"
          onSubmitEditing={sendMessage}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!inputText.trim() || isStreaming) && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!inputText.trim() || isStreaming}
        >
          <Text style={styles.sendBtnText}>发送</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  messageList: { paddingVertical: 12 },

  msgRow: { marginVertical: 4, marginHorizontal: 12, flexDirection: 'row' },
  msgRowRight: { justifyContent: 'flex-end' },
  msgRowLeft: { justifyContent: 'flex-start' },

  aiAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginTop: 2,
  },
  aiAvatarText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },

  bubble: {
    maxWidth: '75%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: '#4F46E5',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  msgText: { fontSize: 15, lineHeight: 22 },
  userMsgText: { color: '#FFFFFF' },
  aiMsgText: { color: '#1F2937' },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
  },
  sendBtn: {
    marginLeft: 8,
    backgroundColor: '#4F46E5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sendBtnDisabled: { backgroundColor: '#C7D2FE' },
  sendBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
