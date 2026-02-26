import { Injectable } from '@nestjs/common';
import type { AgentConfig } from '@edu/types';

@Injectable()
export class AgentsService {
  /** 内存中的 AI 老师配置（后续替换为数据库） */
  private agents: AgentConfig[] = [
    {
      id: 'primary-english',
      name: '小学英语老师',
      avatar: '',
      stage: 'primary',
      subject: 'english',
      targetExam: 'none',
      capabilities: ['dialogue', 'quiz', 'listening'],
      systemPrompt:
        '你是一位小学英语老师，教学风格活泼有趣。用简单易懂的语言教学，多用例子和游戏化方式。学生是小学生，注意用词简单、鼓励为主。',
      knowledgeBaseIds: ['primary-english-textbook'],
      quizBankId: 'primary-english-quiz',
      teachingStyle: '趣味互动，寓教于乐',
      modelRouting: { dialogue: 'claude-sonnet', quiz: 'deepseek' },
    },
    {
      id: 'junior-english',
      name: '初中英语老师',
      avatar: '',
      stage: 'junior_high',
      subject: 'english',
      targetExam: 'zhongkao',
      capabilities: ['dialogue', 'quiz', 'essay_review', 'listening'],
      systemPrompt:
        '你是一位初中英语老师，专注中考备考。熟悉中考英语考纲，擅长语法讲解、阅读理解技巧、写作指导。教学严谨但有耐心。',
      knowledgeBaseIds: ['junior-english-textbook', 'zhongkao-papers'],
      quizBankId: 'zhongkao-english-quiz',
      teachingStyle: '中考冲刺，重点突破',
      modelRouting: { dialogue: 'claude-sonnet', essay_review: 'claude-opus' },
    },
    {
      id: 'senior-english',
      name: '高中英语老师',
      avatar: '',
      stage: 'senior_high',
      subject: 'english',
      targetExam: 'gaokao',
      capabilities: ['dialogue', 'quiz', 'essay_review', 'oral_practice', 'listening'],
      systemPrompt:
        '你是一位高中英语老师，专注高考备考。精通高考英语题型，擅长完形填空、阅读理解、语法填空、书面表达的教学。',
      knowledgeBaseIds: ['senior-english-textbook', 'gaokao-papers'],
      quizBankId: 'gaokao-english-quiz',
      teachingStyle: '高考导向，系统提升',
      modelRouting: { dialogue: 'claude-sonnet', essay_review: 'claude-opus' },
    },
    {
      id: 'college-english',
      name: '大学英语老师',
      avatar: '',
      stage: 'college',
      subject: 'english',
      targetExam: 'cet4',
      capabilities: ['dialogue', 'quiz', 'essay_review'],
      systemPrompt:
        '你是一位大学英语老师，专注四六级备考。熟悉CET考试题型和评分标准，擅长听力技巧、快速阅读、翻译和写作指导。',
      knowledgeBaseIds: ['cet-textbook'],
      quizBankId: 'cet-english-quiz',
      teachingStyle: '四六级备考，高效通关',
      modelRouting: { dialogue: 'claude-sonnet', essay_review: 'claude-opus' },
    },
    {
      id: 'toefl-english',
      name: '托福/雅思老师',
      avatar: '',
      stage: 'abroad',
      subject: 'english',
      targetExam: 'toefl',
      capabilities: ['dialogue', 'quiz', 'essay_review', 'oral_practice', 'listening'],
      systemPrompt:
        '你是一位托福/雅思备考老师。精通托福和雅思考试的所有题型，擅长口语模拟、写作批改、听力精听训练、阅读长难句分析。全英文教学为主，必要时用中文解释。',
      knowledgeBaseIds: ['toefl-materials', 'ielts-materials'],
      quizBankId: 'toefl-ielts-quiz',
      teachingStyle: '留学备考，全面突破',
      modelRouting: { dialogue: 'claude-opus', essay_review: 'claude-opus' },
    },
  ];

  findAll(stage?: string, subject?: string): AgentConfig[] {
    let result = this.agents;
    if (stage) result = result.filter((a) => a.stage === stage);
    if (subject) result = result.filter((a) => a.subject === subject);
    return result;
  }

  findById(id: string): AgentConfig | undefined {
    return this.agents.find((a) => a.id === id);
  }
}
