// 培训考试 store
// 流程：开始考试 → 逐题作答 → 交卷判分 → 成绩留档（本地持久化）
// 题库由知识库自动生成（见 app/knowledge/quiz.ts），本模块只管理考试状态

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { StoreKey } from "../constant";
import {
  EXAM_PASS_RATIO,
  EXAM_QUESTION_COUNT,
  generateQuiz,
  QuizQuestion,
} from "../knowledge/quiz";

export interface ExamRecord {
  date: number;
  score: number;
  total: number;
  passed: boolean;
}

interface ExamStoreState {
  /** 当前场次的题目 */
  questions: QuizQuestion[];
  /** 作答记录：题目 id → 所选选项 */
  answers: Record<string, string>;
  /** 当前题号（从 0 开始） */
  currentIndex: number;
  started: boolean;
  finished: boolean;
  /** 交卷时的判分结果（未交卷为 null） */
  score: number | null;
  /** 成绩历史（最近在前） */
  records: ExamRecord[];
}

interface ExamStoreActions {
  startExam(): void;
  answer(questionId: string, option: string): void;
  goNext(): void;
  goPrev(): void;
  submit(): void;
  reset(): void;
}

const QUESTION_COUNT = EXAM_QUESTION_COUNT;

function buildScore(answers: Record<string, string>, questions: QuizQuestion[]) {
  const correct = questions.filter((q) => answers[q.id] === q.answer).length;
  return {
    score: correct,
    total: questions.length,
    passed: correct / questions.length >= EXAM_PASS_RATIO,
  };
}

export const useExamStore = create<ExamStoreState & ExamStoreActions>()(
  persist(
    (set, get) => ({
      questions: [],
      answers: {},
      currentIndex: 0,
      started: false,
      finished: false,
      score: null,
      records: [],

      /** 开始一场新考试：题库由知识库生成，取前 N 题 */
      startExam() {
        const questions = generateQuiz().slice(0, QUESTION_COUNT);
        set({
          questions,
          answers: {},
          currentIndex: 0,
          started: true,
          finished: false,
          score: null,
        });
      },

      answer(questionId, option) {
        if (get().finished) return;
        set({ answers: { ...get().answers, [questionId]: option } });
      },

      goNext() {
        const { currentIndex, questions } = get();
        if (currentIndex < questions.length - 1) {
          set({ currentIndex: currentIndex + 1 });
        }
      },

      goPrev() {
        const { currentIndex } = get();
        if (currentIndex > 0) {
          set({ currentIndex: currentIndex - 1 });
        }
      },

      /** 交卷判分，成绩留档 */
      submit() {
        const { answers, questions } = get();
        if (questions.length === 0) return;
        const result = buildScore(answers, questions);
        const record: ExamRecord = {
          date: Date.now(),
          score: result.score,
          total: result.total,
          passed: result.passed,
        };
        set({
          finished: true,
          score: result.score,
          records: [record, ...get().records].slice(0, 10),
        });
      },

      reset() {
        set({
          questions: [],
          answers: {},
          currentIndex: 0,
          started: false,
          finished: false,
          score: null,
        });
      },
    }),
    {
      name: StoreKey.Exam,
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
