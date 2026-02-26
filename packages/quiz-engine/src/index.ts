import type {
  QuizQuestion,
  QuizAttempt,
  QuizType,
  Difficulty,
  Stage,
  Subject,
} from '@edu/types';

/** 做题会话 */
export interface QuizSession {
  questions: QuizQuestion[];
  currentIndex: number;
  attempts: QuizAttempt[];
  startTime: number;
}

/** 创建做题会话 */
export function createQuizSession(questions: QuizQuestion[]): QuizSession {
  return {
    questions,
    currentIndex: 0,
    attempts: [],
    startTime: Date.now(),
  };
}

/** 提交答案并生成批改结果 */
export function submitAnswer(
  session: QuizSession,
  userId: string,
  userAnswer: string,
): QuizAttempt {
  const question = session.questions[session.currentIndex];
  if (!question) throw new Error('No current question');

  const isCorrect = checkAnswer(question, userAnswer);
  const attempt: QuizAttempt = {
    id: `attempt_${Date.now()}`,
    userId,
    questionId: question.id,
    userAnswer,
    isCorrect,
    timeSpent: Math.floor((Date.now() - session.startTime) / 1000),
    createdAt: new Date().toISOString(),
  };

  session.attempts.push(attempt);
  session.currentIndex++;
  session.startTime = Date.now();

  return attempt;
}

/** 检查答案是否正确 */
function checkAnswer(question: QuizQuestion, userAnswer: string): boolean {
  const normalize = (s: string) => s.trim().toLowerCase();
  return normalize(question.answer) === normalize(userAnswer);
}

/** 计算做题统计 */
export function getSessionStats(session: QuizSession) {
  const total = session.attempts.length;
  const correct = session.attempts.filter((a) => a.isCorrect).length;
  const avgTime =
    total > 0
      ? session.attempts.reduce((sum, a) => sum + a.timeSpent, 0) / total
      : 0;

  return {
    total,
    correct,
    incorrect: total - correct,
    accuracy: total > 0 ? correct / total : 0,
    avgTimePerQuestion: Math.round(avgTime),
  };
}

/** 获取错题列表 */
export function getWrongQuestions(session: QuizSession): QuizQuestion[] {
  const wrongIds = new Set(
    session.attempts.filter((a) => !a.isCorrect).map((a) => a.questionId),
  );
  return session.questions.filter((q) => wrongIds.has(q.id));
}
