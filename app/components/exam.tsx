"use client";

import { useState } from "react";
import styles from "./exam.module.scss";
import clsx from "clsx";
import { useNavigate } from "react-router-dom";
import { PageShell, PLATFORM_LINKS } from "./page-shell";
import { useExamStore } from "../store/exam";
import { EXAM_PASS_RATIO } from "../knowledge/quiz";

export function ExamPage() {
  const started = useExamStore((s) => s.started);
  const finished = useExamStore((s) => s.finished);

  return (
    <PageShell
      title="培训考试"
      subtitle="学一遍，考一遍，心里有底"
      quickLinks={PLATFORM_LINKS}
    >
      {!started && <HomeView />}
      {started && !finished && <ExamView />}
      {started && finished && <ResultView />}
    </PageShell>
  );
}

/** 未开始：说明 + 历史成绩 */
function HomeView() {
  const startExam = useExamStore((s) => s.startExam);
  const records = useExamStore((s) => s.records);
  const navigate = useNavigate();

  return (
    <div className={styles["view-wrap"]}>
      <div className={styles["intro-card"]}>
        <div className={styles["intro-title"]}>考试说明</div>
        <ul className={styles["intro-list"]}>
          <li>一共 20 道题，有判断题，也有选择题</li>
          <li>考的是咱们平时干活的安全规矩，题目都是从标准作业和法规里出的</li>
          <li>及格线 {Math.round(EXAM_PASS_RATIO * 100)} 分，答对 16 道就算过</li>
          <li>交卷以后能看答案，错在哪、应该咋做，讲得清清楚楚</li>
          <li>考几次都行，成绩都给你记着</li>
        </ul>
        <div className={styles["intro-actions"]}>
          <button className={styles["start-btn"]} onClick={startExam}>
            开始考试
          </button>
          <button
            className={styles["study-btn"]}
            onClick={() => navigate("/knowledge")}
          >
            先去查查标准作业
          </button>
        </div>
      </div>

      {records.length > 0 && (
        <div className={styles["records"]}>
          <div className={styles["records-title"]}>最近成绩</div>
          {records.map((r, i) => (
            <div key={i} className={styles["record-row"]}>
              <span
                className={clsx(
                  styles["record-score"],
                  r.passed && styles["record-passed"],
                )}
              >
                {r.passed ? "✅ 合格" : "❌ 没考过"}
              </span>
              <span>
                {r.score}/{r.total} 分
              </span>
              <span className={styles["record-date"]}>
                {formatTime(r.date)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** 考试中：逐题作答 */
function ExamView() {
  const questions = useExamStore((s) => s.questions);
  const answers = useExamStore((s) => s.answers);
  const currentIndex = useExamStore((s) => s.currentIndex);
  const answer = useExamStore((s) => s.answer);
  const goNext = useExamStore((s) => s.goNext);
  const goPrev = useExamStore((s) => s.goPrev);
  const submit = useExamStore((s) => s.submit);

  const q = questions[currentIndex];
  const selected = answers[q.id];
  const answeredCount = questions.filter((x) => answers[x.id]).length;
  const isLast = currentIndex === questions.length - 1;

  return (
    <div className={styles["view-wrap"]}>
      <div className={styles.progress}>
        第 {currentIndex + 1} / {questions.length} 题 · 已答 {answeredCount} 题
      </div>
      <div className={styles["question-card"]}>
        <div className={styles["question-type"]}>
          {q.type === "judge" ? "判断题" : "选择题"}
          <span className={styles["question-source"]}>{q.source}</span>
        </div>
        <div className={styles["question-stem"]}>{q.stem}</div>
        <div className={styles.options}>
          {q.options.map((opt) => (
            <button
              key={opt}
              className={clsx(
                styles["option-btn"],
                selected === opt && styles["option-selected"],
              )}
              onClick={() => answer(q.id, opt)}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
      <div className={styles["nav-row"]}>
        <button
          className={styles["nav-btn"]}
          disabled={currentIndex === 0}
          onClick={goPrev}
        >
          上一题
        </button>
        {isLast ? (
          <button
            className={clsx(styles["nav-btn"], styles["submit-btn"])}
            disabled={answeredCount < questions.length}
            onClick={submit}
            title={answeredCount < questions.length ? "还有没答的题，答完才能交卷" : ""}
          >
            交卷
          </button>
        ) : (
          <button className={styles["nav-btn"]} onClick={goNext}>
            下一题
          </button>
        )}
      </div>
      {isLast && answeredCount < questions.length && (
        <div className={styles["submit-hint"]}>
          还有 {questions.length - answeredCount} 题没答，答完才能交卷
        </div>
      )}
    </div>
  );
}

/** 交卷后：成绩 + 错题回顾 */
function ResultView() {
  const questions = useExamStore((s) => s.questions);
  const answers = useExamStore((s) => s.answers);
  const score = useExamStore((s) => s.score)!;
  const startExam = useExamStore((s) => s.startExam);
  const reset = useExamStore((s) => s.reset);
  const [showReview, setShowReview] = useState(false);

  const wrong = questions.filter((q) => answers[q.id] !== q.answer);
  const passed = score / questions.length >= EXAM_PASS_RATIO;

  return (
    <div className={styles["view-wrap"]}>
      <div
        className={clsx(
          styles["score-card"],
          passed ? styles["score-passed"] : styles["score-failed"],
        )}
      >
        <div className={styles["score-big"]}>
          {score} / {questions.length}
        </div>
        <div className={styles["score-text"]}>
          {passed
            ? "考过了！安全规矩记在脑子里，干活才踏实"
            : "差一点，别灰心。看看错在哪，再考一回"}
        </div>
      </div>

      <div className={styles["result-actions"]}>
        <button
          className={styles["review-btn"]}
          onClick={() => setShowReview((v) => !v)}
        >
          {showReview ? "收起错题" : "看看错在哪（" + wrong.length + "题）"}
        </button>
        <button
          className={styles["retry-btn"]}
          onClick={() => {
            reset();
            startExam();
          }}
        >
          再考一次
        </button>
      </div>

      {showReview &&
        wrong.map((q) => (
          <div key={q.id} className={styles["review-card"]}>
            <div className={styles["review-stem"]}>
              {q.type === "judge" ? "判断题" : "选择题"}：{q.stem}
            </div>
            <div className={styles["review-answer"]}>
              <span className={styles["wrong-answer"]}>
                你选的：{answers[q.id] ?? "没答"}
              </span>
              <span className={styles["right-answer"]}>
                正确答案：{q.answer}
              </span>
            </div>
            <div className={styles["review-explanation"]}>{q.explanation}</div>
          </div>
        ))}
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
