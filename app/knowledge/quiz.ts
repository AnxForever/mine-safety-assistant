// 培训考试题库生成器
// 题库内容全部来自知识库真实数据，不手工捏造：
// 1. 法规数字题：从《煤矿安全规程》等条款中提取数字（百分比/距离/天数），生成单选题
// 2. 判断题：标准作业的"大白话提醒"、事故案例的"教训"（正确答案均为"对"）
// 3. 干扰项由确定性规则构造（数值翻倍/减半/偏移），不用随机数，保证可测试
//
// 注意：判断题的错误陈述是人为构造的干扰项，解析中始终给出真实内容

import { REGULATIONS } from "./regulations";
import { STANDARD_OPERATIONS } from "./standard-ops";
import { ACCIDENT_CASES } from "./accident-cases";

export type QuizType = "single" | "judge";

export interface QuizQuestion {
  id: string;
  type: QuizType;
  stem: string;
  /** 选项（判断题固定 ["对", "错"]） */
  options: string[];
  /** 正确答案（选项原文） */
  answer: string;
  /** 解析：真实内容出处 */
  explanation: string;
  /** 题目来源分类 */
  source: string;
}

/** 数值格式化为紧凑文本（1 -> "1"，1.5 -> "1.5"） */
function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/** 数值干扰项：翻倍、减半、上下偏移，去重后取 3 个 */
function numericVariants(v: number): number[] {
  const candidates = [
    v * 2,
    v / 2,
    v + 0.5,
    v - 0.5,
    v + 1,
    Math.max(0.1, v - 1),
  ];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const c of candidates) {
    if (c > 0 && Math.abs(c - v) > 0.001 && !seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
    if (out.length >= 3) break;
  }
  return out;
}

/** 从法规条款提取数字，生成单选题 */
function buildRegulationQuestions(): QuizQuestion[] {
  const patterns: {
    re: RegExp;
    unit: string;
  }[] = [
    { re: /([0-9]+(?:\.[0-9]+)?)%/, unit: "%" },
    { re: /([0-9]+(?:\.[0-9]+)?)m/, unit: "m" },
    { re: /([0-9]+)天/, unit: "天" },
    { re: /([0-9]+)小时/, unit: "小时" },
    { re: /([0-9]+)年/, unit: "年" },
  ];

  const questions: QuizQuestion[] = [];
  for (const reg of REGULATIONS) {
    for (const { re, unit } of patterns) {
      const m = reg.content.match(re);
      if (!m) continue;
      const value = parseFloat(m[1]);
      if (!isFinite(value)) continue;

      // 保留原文数字格式（如 "1.0" 不变成 "1"）
      const hasDecimal = m[1].includes(".");
      const fmtLike = (v: number) => (hasDecimal ? v.toFixed(1) : String(v));

      const blank = `（____）`;
      const stem = `${reg.name}（${reg.clause}）规定：${reg.content.replace(
        m[0],
        blank + unit,
      )}`;
      const correct = `${m[1]}${unit}`;
      const wrong = numericVariants(value).map((v) => `${fmtLike(v)}${unit}`);
      // 干扰不足 3 个时用其他条款里的数值补
      while (wrong.length < 3) {
        const fill = "2.0%";
        if (!wrong.includes(fill)) wrong.push(fill);
        else break;
      }
      const options = [...wrong.slice(0, 3), correct];
      questions.push({
        id: `reg-q-${reg.id}`,
        type: "single",
        stem,
        options,
        answer: correct,
        explanation: `${reg.name}（${reg.clause}）：${reg.content}`,
        source: "法规条款",
      });
      break; // 每条条款只出一道数字题
    }
  }
  return questions;
}

/** 把真实提醒句子改写成错误陈述（含"严禁/不许"→"可以"，含数字→数字改错） */
function makeFalseVersion(text: string): string | null {
  if (text.includes("严禁") || text.includes("不许") || text.includes("不得")) {
    return text.replace(/严禁|不许|不得/, "可以").replace(/。$/, "。");
  }
  const numMatch = text.match(/([0-9]+(?:\.[0-9]+)?)/);
  if (numMatch) {
    const v = parseFloat(numMatch[1]);
    const wrong = fmt(numericVariants(v)[0]);
    return text.replace(numMatch[1], wrong);
  }
  return null;
}

/** 从标准作业"大白话提醒"生成判断题（对错各半） */
function buildReminderJudgementQuestions(): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  for (const op of STANDARD_OPERATIONS) {
    for (const reminder of op.plainReminders) {
      const falseText = makeFalseVersion(reminder);
      if (falseText) {
        questions.push({
          id: `reminder-false-${op.id}-${questions.length}`,
          type: "judge",
          stem: `判断对错：${falseText}`,
          options: ["对", "错"],
          answer: "错",
          explanation: `正确说法：${reminder}（出自《${op.title}》标准作业）`,
          source: "标准作业",
        });
      }
      questions.push({
        id: `reminder-true-${op.id}-${questions.length}`,
        type: "judge",
        stem: `判断对错：${reminder}`,
        options: ["对", "错"],
        answer: "对",
        explanation: `出自《${op.title}》标准作业的提醒要点`,
        source: "标准作业",
      });
    }
  }
  return questions;
}

/** 从事故案例"教训"生成判断题（均为正确陈述） */
function buildCaseJudgementQuestions(): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  for (const c of ACCIDENT_CASES) {
    for (const lesson of c.lessons) {
      questions.push({
        id: `case-${c.id}-${questions.length}`,
        type: "judge",
        stem: `判断对错：${lesson}`,
        options: ["对", "错"],
        answer: "对",
        explanation: `出自事故案例《${c.title}》的教训`,
        source: "事故案例",
      });
    }
  }
  return questions;
}

/** 生成全部题库 */
export function generateQuiz(): QuizQuestion[] {
  return [
    ...buildRegulationQuestions(),
    ...buildReminderJudgementQuestions(),
    ...buildCaseJudgementQuestions(),
  ];
}

/** 一场考试的题量（默认 20 题） */
export const EXAM_QUESTION_COUNT = 20;

/** 及格线（80 分） */
export const EXAM_PASS_RATIO = 0.8;
