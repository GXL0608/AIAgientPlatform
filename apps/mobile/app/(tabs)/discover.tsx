import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Stage, Subject } from '@edu/types';

const STAGES: { key: Stage; label: string }[] = [
  { key: 'primary', label: '小学' },
  { key: 'junior_high', label: '初中' },
  { key: 'senior_high', label: '高中' },
  { key: 'college', label: '大学' },
  { key: 'abroad', label: '留学考试' },
];

const SUBJECTS: { key: Subject; label: string; icon: string }[] = [
  { key: 'english', label: '英语', icon: 'A' },
  { key: 'math', label: '数学', icon: '∑' },
  { key: 'chinese', label: '语文', icon: '文' },
  { key: 'physics', label: '物理', icon: 'F' },
  { key: 'chemistry', label: '化学', icon: 'H' },
  { key: 'biology', label: '生物', icon: 'B' },
  { key: 'history', label: '历史', icon: '史' },
  { key: 'geography', label: '地理', icon: '地' },
  { key: 'politics', label: '政治', icon: '政' },
  { key: 'general', label: '通用技能', icon: '★' },
];

export default function DiscoverScreen() {
  const [selectedStage, setSelectedStage] = React.useState<Stage>('junior_high');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>发现</Text>

      {/* 学段选择 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.stageScroll}
        contentContainerStyle={styles.stageContent}
      >
        {STAGES.map((s) => (
          <TouchableOpacity
            key={s.key}
            style={[
              styles.stageTab,
              selectedStage === s.key && styles.stageTabActive,
            ]}
            onPress={() => setSelectedStage(s.key)}
          >
            <Text
              style={[
                styles.stageTabText,
                selectedStage === s.key && styles.stageTabTextActive,
              ]}
            >
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* 学科网格 */}
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {SUBJECTS.map((sub) => (
            <TouchableOpacity key={sub.key} style={styles.subjectCard}>
              <View style={styles.subjectIcon}>
                <Text style={styles.subjectIconText}>{sub.icon}</Text>
              </View>
              <Text style={styles.subjectLabel}>{sub.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  stageScroll: { marginTop: 16 },
  stageContent: { paddingHorizontal: 16, gap: 8 },
  stageTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  stageTabActive: { backgroundColor: '#4F46E5' },
  stageTabText: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
  stageTabTextActive: { color: '#FFFFFF' },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    marginTop: 16,
  },
  subjectCard: {
    width: '30%',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 20,
    margin: '1.5%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  subjectIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subjectIconText: { fontSize: 20, fontWeight: '700', color: '#4F46E5' },
  subjectLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginTop: 8,
  },
});
