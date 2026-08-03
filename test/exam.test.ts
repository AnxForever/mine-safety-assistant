import { useExamStore } from "../app/store/exam";
import { EXAM_PASS_RATIO } from "../app/knowledge/quiz";

describe("exam store", () => {
  beforeEach(() => {
    useExamStore.getState().reset();
  });

  test("startExam generates questions and resets progress", () => {
    const store = useExamStore.getState();
    store.startExam();
    const s = useExamStore.getState();
    expect(s.started).toBe(true);
    expect(s.finished).toBe(false);
    expect(s.questions.length).toBe(20);
    expect(s.currentIndex).toBe(0);
    expect(Object.keys(s.answers).length).toBe(0);
  });

  test("answer records selection and navigation works", () => {
    useExamStore.getState().startExam();
    const s = useExamStore.getState();
    const q0 = s.questions[0];
    s.answer(q0.id, q0.options[0]);
    expect(useExamStore.getState().answers[q0.id]).toBe(q0.options[0]);

    useExamStore.getState().goNext();
    expect(useExamStore.getState().currentIndex).toBe(1);
    useExamStore.getState().goPrev();
    expect(useExamStore.getState().currentIndex).toBe(0);
    // 第一题不能再往前
    useExamStore.getState().goPrev();
    expect(useExamStore.getState().currentIndex).toBe(0);
  });

  test("all-correct answers give full score and pass", () => {
    const store = useExamStore.getState();
    store.startExam();
    const s = useExamStore.getState();
    for (const q of s.questions) {
      s.answer(q.id, q.answer);
    }
    useExamStore.getState().submit();
    const after = useExamStore.getState();
    expect(after.score).toBe(20);
    expect(after.finished).toBe(true);
    expect(after.records[0].passed).toBe(true);
  });

  test("all-wrong answers give zero and fail", () => {
    const store = useExamStore.getState();
    store.startExam();
    const s = useExamStore.getState();
    for (const q of s.questions) {
      const wrong = q.options.find((o) => o !== q.answer)!;
      s.answer(q.id, wrong);
    }
    useExamStore.getState().submit();
    expect(useExamStore.getState().score).toBe(0);
    expect(useExamStore.getState().records[0].passed).toBe(false);
  });

  test("passing boundary matches EXAM_PASS_RATIO", () => {
    const store = useExamStore.getState();
    store.startExam();
    const s = useExamStore.getState();
    const passCount = Math.round(s.questions.length * EXAM_PASS_RATIO);
    s.questions.slice(0, passCount).forEach((q) => s.answer(q.id, q.answer));
    useExamStore.getState().submit();
    expect(useExamStore.getState().records[0].passed).toBe(true);
  });

  test("answers cannot be changed after submit", () => {
    const store = useExamStore.getState();
    store.startExam();
    const s = useExamStore.getState();
    const q0 = s.questions[0];
    s.answer(q0.id, q0.answer);
    useExamStore.getState().submit();
    const wrong = q0.options.find((o) => o !== q0.answer)!;
    useExamStore.getState().answer(q0.id, wrong);
    expect(useExamStore.getState().answers[q0.id]).toBe(q0.answer);
  });

  test("records keep at most 10 entries", () => {
    const store = useExamStore.getState();
    for (let i = 0; i < 12; i++) {
      store.startExam();
      const s = useExamStore.getState();
      for (const q of s.questions) s.answer(q.id, q.answer);
      useExamStore.getState().submit();
    }
    expect(useExamStore.getState().records.length).toBeLessThanOrEqual(10);
  });
});
