import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import type { AgentConfig, Message } from '@edu/types';

// ============================================================
// ChatBubble — 对话气泡
// ============================================================

interface ChatBubbleProps {
  message: Message;
  isUser: boolean;
}

export function ChatBubble({ message, isUser }: ChatBubbleProps) {
  return (
    <View
      style={[
        styles.bubbleContainer,
        isUser ? styles.bubbleRight : styles.bubbleLeft,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.assistantBubble,
        ]}
      >
        <Text
          style={[
            styles.bubbleText,
            isUser ? styles.userText : styles.assistantText,
          ]}
        >
          {message.content}
        </Text>
      </View>
    </View>
  );
}

// ============================================================
// TeacherCard — AI 老师卡片
// ============================================================

interface TeacherCardProps {
  agent: AgentConfig;
  onPress: (agent: AgentConfig) => void;
}

export function TeacherCard({ agent, onPress }: TeacherCardProps) {
  return (
    <TouchableOpacity
      style={styles.teacherCard}
      onPress={() => onPress(agent)}
      activeOpacity={0.7}
    >
      <Image source={{ uri: agent.avatar }} style={styles.teacherAvatar} />
      <View style={styles.teacherInfo}>
        <Text style={styles.teacherName}>{agent.name}</Text>
        <Text style={styles.teacherStyle} numberOfLines={1}>
          {agent.teachingStyle}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ============================================================
// ProgressRing — 学习进度环
// ============================================================

interface ProgressRingProps {
  progress: number; // 0-1
  size?: number;
  label?: string;
}

export function ProgressRing({
  progress,
  size = 80,
  label,
}: ProgressRingProps) {
  const percentage = Math.round(progress * 100);
  return (
    <View style={[styles.progressContainer, { width: size, height: size }]}>
      <Text style={styles.progressText}>{percentage}%</Text>
      {label && <Text style={styles.progressLabel}>{label}</Text>}
    </View>
  );
}

// ============================================================
// Styles
// ============================================================

const styles = StyleSheet.create({
  // ChatBubble
  bubbleContainer: {
    marginVertical: 4,
    marginHorizontal: 12,
  },
  bubbleRight: {
    alignItems: 'flex-end',
  },
  bubbleLeft: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: '#4F46E5',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: '#F3F4F6',
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 22,
  },
  userText: {
    color: '#FFFFFF',
  },
  assistantText: {
    color: '#1F2937',
  },

  // TeacherCard
  teacherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginVertical: 6,
    marginHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  teacherAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E5E7EB',
  },
  teacherInfo: {
    marginLeft: 12,
    flex: 1,
  },
  teacherName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  teacherStyle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },

  // ProgressRing
  progressContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: '#4F46E5',
  },
  progressText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4F46E5',
  },
  progressLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
});
