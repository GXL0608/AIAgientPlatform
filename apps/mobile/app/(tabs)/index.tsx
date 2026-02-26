import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AgentConfig, Stage } from '@edu/types';

/** 模拟数据：英语 AI 老师列表 */
const MOCK_AGENTS: AgentConfig[] = [
  {
    id: 'primary-english',
    name: '小学英语老师',
    avatar: '',
    stage: 'primary',
    subject: 'english',
    targetExam: 'none',
    capabilities: ['dialogue', 'quiz', 'listening'],
    systemPrompt: '',
    knowledgeBaseIds: [],
    quizBankId: '',
    teachingStyle: '趣味互动，寓教于乐',
    modelRouting: {},
  },
  {
    id: 'junior-english',
    name: '初中英语老师',
    avatar: '',
    stage: 'junior_high',
    subject: 'english',
    targetExam: 'zhongkao',
    capabilities: ['dialogue', 'quiz', 'essay_review', 'listening'],
    systemPrompt: '',
    knowledgeBaseIds: [],
    quizBankId: '',
    teachingStyle: '中考冲刺，重点突破',
    modelRouting: {},
  },
  {
    id: 'senior-english',
    name: '高中英语老师',
    avatar: '',
    stage: 'senior_high',
    subject: 'english',
    targetExam: 'gaokao',
    capabilities: ['dialogue', 'quiz', 'essay_review', 'oral_practice', 'listening'],
    systemPrompt: '',
    knowledgeBaseIds: [],
    quizBankId: '',
    teachingStyle: '高考导向，系统提升',
    modelRouting: {},
  },
  {
    id: 'college-english',
    name: '大学英语老师',
    avatar: '',
    stage: 'college',
    subject: 'english',
    targetExam: 'cet4',
    capabilities: ['dialogue', 'quiz', 'essay_review'],
    systemPrompt: '',
    knowledgeBaseIds: [],
    quizBankId: '',
    teachingStyle: '四六级备考，高效通关',
    modelRouting: {},
  },
  {
    id: 'toefl-english',
    name: '托福/雅思老师',
    avatar: '',
    stage: 'abroad',
    subject: 'english',
    targetExam: 'toefl',
    capabilities: ['dialogue', 'quiz', 'essay_review', 'oral_practice', 'listening'],
    systemPrompt: '',
    knowledgeBaseIds: [],
    quizBankId: '',
    teachingStyle: '留学备考，全面突破',
    modelRouting: {},
  },
];

const STAGE_LABELS: Record<Stage, string> = {
  primary: '小学',
  junior_high: '初中',
  senior_high: '高中',
  college: '大学',
  abroad: '留学',
};

export default function HomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* 顶部欢迎 */}
        <View style={styles.header}>
          <Text style={styles.greeting}>今天想学什么？</Text>
          <Text style={styles.subtitle}>选择你的 AI 老师，开始学习</Text>
        </View>

        {/* 学段快捷入口 */}
        <View style={styles.stageRow}>
          {Object.entries(STAGE_LABELS).map(([key, label]) => (
            <TouchableOpacity key={key} style={styles.stageChip}>
              <Text style={styles.stageChipText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* AI 老师列表 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>英语老师</Text>
          {MOCK_AGENTS.map((agent) => (
            <TouchableOpacity
              key={agent.id}
              style={styles.agentCard}
              activeOpacity={0.7}
              onPress={() => router.push(`/chat/${agent.id}`)}
            >
              <View style={styles.agentAvatar}>
                <Text style={styles.agentAvatarText}>
                  {agent.name.charAt(0)}
                </Text>
              </View>
              <View style={styles.agentInfo}>
                <Text style={styles.agentName}>{agent.name}</Text>
                <Text style={styles.agentStyle}>{agent.teachingStyle}</Text>
                <View style={styles.tagRow}>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>
                      {STAGE_LABELS[agent.stage]}
                    </Text>
                  </View>
                  {agent.capabilities.includes('oral_practice') && (
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>口语</Text>
                    </View>
                  )}
                  {agent.capabilities.includes('essay_review') && (
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>作文批改</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  greeting: { fontSize: 26, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 15, color: '#6B7280', marginTop: 4 },

  stageRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  stageChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 20,
  },
  stageChipText: { fontSize: 13, color: '#4F46E5', fontWeight: '500' },

  section: { paddingHorizontal: 8 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 12,
    marginBottom: 8,
  },

  agentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginVertical: 5,
    marginHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  agentAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  agentAvatarText: { color: '#FFFFFF', fontSize: 20, fontWeight: '600' },
  agentInfo: { marginLeft: 14, flex: 1 },
  agentName: { fontSize: 16, fontWeight: '600', color: '#111827' },
  agentStyle: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  tagRow: { flexDirection: 'row', marginTop: 6, gap: 6 },
  tag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: { fontSize: 11, color: '#6B7280' },
});
