// ============================================================
// AI 老师 / 智能体
// ============================================================

/** 学段 */
export type Stage =
  | 'primary'       // 小学
  | 'junior_high'   // 初中
  | 'senior_high'   // 高中
  | 'college'       // 大学
  | 'abroad';       // 留学考试

/** 学科 */
export type Subject =
  | 'english'
  | 'math'
  | 'chinese'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'history'
  | 'geography'
  | 'politics'
  | 'general';      // 通用（社交礼仪、学习方法等）

/** 考试目标 */
export type ExamTarget =
  | 'zhongkao'      // 中考
  | 'gaokao'        // 高考
  | 'cet4'          // 四级
  | 'cet6'          // 六级
  | 'toefl'
  | 'ielts'
  | 'gre'
  | 'none';

/** AI 老师能力 */
export type TeacherCapability =
  | 'dialogue'        // 对话教学
  | 'quiz'            // 做题
  | 'essay_review'    // 作文批改
  | 'oral_practice'   // 口语练习
  | 'listening'       // 听力训练
  | 'formula'         // 公式推导
  | 'experiment';     // 实验模拟

/** AI 老师配置 */
export interface AgentConfig {
  id: string;
  name: string;
  avatar: string;
  stage: Stage;
  subject: Subject;
  targetExam: ExamTarget;
  capabilities: TeacherCapability[];
  systemPrompt: string;
  knowledgeBaseIds: string[];
  quizBankId: string;
  teachingStyle: string;
  modelRouting: Record<string, string>;
  url: string;
  jumpMethod: 'new_tab' | 'embedded' | 'redirect';
  isPublished?: boolean;
}

// ============================================================
// 用户
// ============================================================

export interface User {
  id: string;
  phone?: string;
  username?: string;
  email?: string;
  nickname: string;
  avatar?: string;
  role: 'user' | 'admin';
  currentStage: Stage;
  targetExam: ExamTarget;
  subscription?: Subscription;
  createdAt: string;
}

// ============================================================
// 订阅
// ============================================================

export type SubscriptionTier =
  | 'free'
  | 'single_subject'   // 单科包
  | 'zhongkao'          // 中考冲刺包
  | 'gaokao'            // 高考冲刺包
  | 'abroad'            // 留学英语包
  | 'vip';              // 全科 VIP

export interface Subscription {
  id: string;
  userId: string;
  tier: SubscriptionTier;
  subject?: Subject;       // 单科包时指定学科
  startDate: string;
  endDate: string;
  autoRenew: boolean;
  platform: 'ios' | 'android' | 'web';
}

// ============================================================
// 对话 / 消息
// ============================================================

export type MessageRole = 'user' | 'assistant' | 'system';

export type MessageContentType =
  | 'text'
  | 'quiz'          // 题目
  | 'quiz_result'   // 批改结果
  | 'audio'         // 听力/口语音频
  | 'image'
  | 'latex';         // 数学公式

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  contentType: MessageContentType;
  content: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  agentId: string;
  title: string;
  lastMessage?: string;
  updatedAt: string;
  createdAt: string;
}

// ============================================================
// 题目 / 做题
// ============================================================

export type QuizType =
  | 'single_choice'     // 单选
  | 'multiple_choice'   // 多选
  | 'fill_blank'        // 填空
  | 'true_false'        // 判断
  | 'essay'             // 主观题/作文
  | 'reading';          // 阅读理解

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface QuizQuestion {
  id: string;
  type: QuizType;
  subject: Subject;
  stage: Stage;
  knowledgePoints: string[];
  difficulty: Difficulty;
  content: string;           // 题目内容（支持 Markdown/LaTeX）
  options?: string[];        // 选择题选项
  answer: string;            // 正确答案
  explanation: string;       // 解析
  source?: string;           // 来源（如"2024年北京中考"）
}

export interface QuizAttempt {
  id: string;
  userId: string;
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
  timeSpent: number;         // 秒
  createdAt: string;
}

// ============================================================
// 学习进度
// ============================================================

export interface LearningProgress {
  userId: string;
  agentId: string;
  totalQuestions: number;
  correctCount: number;
  studyDays: number;
  weakPoints: string[];      // 薄弱知识点
  lastStudyAt: string;
}

// ============================================================
// 用户设置
// ============================================================

export interface UserSettings {
  theme: 'system' | 'light' | 'dark';
  language: string;
  fontSize: 'small' | 'medium' | 'large';
  searchEnabled: boolean;
  memoryEnabled: boolean;
  contentRecommendation: boolean;
  notificationEnabled: boolean;
  studyReminder: boolean;
  reminderTime: string;
  autoPlayAudio: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
  settings: UserSettings;
}

// ============================================================
// API 响应
// ============================================================

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
