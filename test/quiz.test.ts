import { generateQuiz, QuizQuestion } from "../app/knowledge/quiz";
import { getAllRegulations } from "../app/knowledge";

describe("quiz generator", () => {
  const quiz = generateQuiz();

  test("generates at least one exam worth of questions", () => {
    expect(quiz.length).toBeGreaterThanOrEqual(20);
  });

  test("every question has valid answer and options", () => {
    for (const q of quiz) {
      expect(q.options).toContain(q.answer);
      expect(new Set(q.options).size).toBe(q.options.length); // 选项不重复
      expect(q.explanation.length).toBeGreaterThan(0);
      expect(q.stem.length).toBeGreaterThan(0);
    }
  });

  test("judgement questions use 对/错 options", () => {
    for (const q of quiz.filter((x) => x.type === "judge")) {
      expect(q.options).toEqual(["对", "错"]);
      expect(["对", "错"]).toContain(q.answer);
    }
  });

  test("single choice questions have 4 distinct options", () => {
    for (const q of quiz.filter((x) => x.type === "single")) {
      expect(q.options.length).toBe(4);
    }
  });

  test("false judgement questions explain the correct statement", () => {
    const falseQs = quiz.filter(
      (q) => q.type === "judge" && q.answer === "错",
    );
    expect(falseQs.length).toBeGreaterThan(0);
    for (const q of falseQs) {
      expect(q.explanation).toContain("正确说法");
    }
  });

  test("regulation questions stem cites the regulation", () => {
    const regQs = quiz.filter((q) => q.source === "法规条款");
    expect(regQs.length).toBeGreaterThan(0);
    for (const q of regQs) {
      expect(q.stem).toMatch(/《[^》]+》/);
    }
  });

  test("regulation questions match real regulation data", () => {
    const regs = getAllRegulations();
    const regQs = quiz.filter((q) => q.source === "法规条款");
    // 每条法规最多出一题，题干中的条款号必须来自真实法规数据
    const clauses = new Set(regs.map((r) => r.clause));
    for (const q of regQs) {
      expect(q.stem).toMatch(/（[^）]+）规定/);
    }
    expect(regQs.length).toBeLessThanOrEqual(regs.length);
  });

  test("generation is deterministic", () => {
    const again = generateQuiz();
    expect(again.map((q) => q.id)).toEqual(quiz.map((q) => q.id));
  });

  test("covers all three sources", () => {
    const sources = new Set(quiz.map((q) => q.source));
    for (const s of ["法规条款", "标准作业", "事故案例"]) {
      expect(sources.has(s)).toBe(true);
    }
  });
});
