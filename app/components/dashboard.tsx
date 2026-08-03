"use client";

import { useState } from "react";
import styles from "./dashboard.module.scss";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { PageShell, PLATFORM_LINKS } from "./page-shell";
import { useHazardStore } from "../store/hazard";
import { useExamStore } from "../store/exam";
import { useMeetingStore } from "../store/meeting";
import {
  getAllAccidentCases,
  getAllRegulations,
  getAllRisks,
  getAllStandardOperations,
} from "../knowledge";
import {
  examStats,
  hazardStats,
  knowledgeStats,
  meetingStats,
  topCategories,
} from "./dashboard-stats";

export function DashboardPage() {
  const hazards = useHazardStore((s) => s.hazards);
  const examRecords = useExamStore((s) => s.records);
  const meetings = useMeetingStore((s) => s.meetings);

  const hz = hazardStats(hazards);
  const kb = knowledgeStats(
    getAllStandardOperations(),
    getAllRisks(),
    getAllAccidentCases(),
    getAllRegulations(),
  );
  const ex = examStats(examRecords);
  const mt = meetingStats(meetings);

  return (
    <PageShell
      title="安全看板"
      subtitle="数字不骗人，哪块薄弱看哪块"
      quickLinks={PLATFORM_LINKS}
    >
      <HazardSection stats={hz} hazards={hazards} />
      <KnowledgeSection stats={kb} />
      <ExamSection stats={ex} records={examRecords} />
      <MeetingSection stats={mt} />
    </PageShell>
  );
}

/** 板块标题行 + 去办理入口 */
function SectionHead(props: { title: string; action: { label: string; path: string } }) {
  const navigate = useNavigate();
  return (
    <div className={styles["section-head"]}>
      <h2 className={styles["section-title"]}>{props.title}</h2>
      <button
        className={styles["goto-btn"]}
        onClick={() => navigate(props.action.path)}
      >
        {props.action.label} →
      </button>
    </div>
  );
}

/** 隐患闭环板块 */
function HazardSection(props: {
  stats: ReturnType<typeof hazardStats>;
  hazards: ReturnType<typeof useHazardStore.getState>["hazards"];
}) {
  const { stats: s } = props;
  const [showTable, setShowTable] = useState(false);
  const hasData = s.total > 0;

  return (
    <section className={styles.section}>
      <SectionHead
        title="隐患闭环"
        action={{ label: "去办理", path: "/hazard" }}
      />

      {!hasData && (
        <div className={styles.empty}>
          还没有隐患记录。去「隐患闭环」里登记几条，这里就有数了。
        </div>
      )}

      {hasData && (
        <>
          <div className={styles["stat-grid"]}>
            <StatTile value={s.total} label="隐患总数" />
            <StatTile value={s.closed} label="已销号" tone="good" />
            <StatTile value={s.rectifying + s.verifying} label="正在办" />
            <StatTile value={s.overdue} label="超期没办完" tone="danger" />
          </div>

          <div className={styles["rate-block"]}>
            <div className={styles["rate-label"]}>
              闭环率
              <span className={styles["rate-num"]}>
                {Math.round(s.closeRate * 100)}%
              </span>
            </div>
            <div className={styles["bar-track"]}>
              <div
                className={clsx(
                  styles["bar-fill"],
                  styles["rate-fill-good"],
                )}
                style={{ width: `${s.closeRate * 100}%` }}
              />
            </div>
          </div>

          {s.major > 0 && (
            <div className={styles["major-banner"]}>
              🔴 有 {s.major} 条重大隐患，得停产处理的大事，抓紧盯住！
            </div>
          )}

          <h3 className={styles["sub-title"]}>风险等级分布</h3>
          <div className={styles["bar-group"]}>
            {s.byLevel.map((l) => (
              <BarRow
                key={l.level}
                label={
                  l.level === "重大"
                    ? "🔴 重大"
                    : l.level === "一般"
                      ? "🟡 一般"
                      : l.level
                }
                count={l.count}
                max={Math.max(...s.byLevel.map((x) => x.count), 1)}
                color={
                  l.level === "重大"
                    ? "#e05252"
                    : l.level === "一般"
                      ? "#e6a23c"
                      : undefined
                }
              />
            ))}
          </div>

          <h3 className={styles["sub-title"]}>问题出在哪一类</h3>
          <div className={styles["bar-group"]}>
            {topCategories(s.byCategory).map((c) => (
              <BarRow key={c.category} label={c.category} count={c.count} max={s.byCategory[0]?.count || 1} />
            ))}
          </div>

          <button
            className={styles["detail-btn"]}
            onClick={() => setShowTable((v) => !v)}
          >
            {showTable ? "收起明细" : "看隐患明细"}
          </button>
          {showTable && <HazardTable />}
        </>
      )}
    </section>
  );
}

function HazardTable() {
  const hazards = useHazardStore((s) => s.hazards);
  return (
    <div className={styles["table-wrap"]}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>编号</th>
            <th>问题</th>
            <th>类型</th>
            <th>等级</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {hazards.slice(0, 20).map((h) => (
            <tr key={h.id}>
              <td className={styles["td-mono"]}>{h.no}</td>
              <td>{h.description}</td>
              <td>{h.category}</td>
              <td>{h.level}</td>
              <td>{h.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 知识库板块 */
function KnowledgeSection(props: { stats: ReturnType<typeof knowledgeStats> }) {
  const { stats: s } = props;
  return (
    <section className={styles.section}>
      <SectionHead
        title="知识库"
        action={{ label: "去查询", path: "/knowledge" }}
      />
      <div className={styles["stat-grid"]}>
        <StatTile value={s.operations} label="标准作业" />
        <StatTile value={s.risks} label="风险条目" />
        <StatTile value={s.cases} label="事故案例" />
        <StatTile value={s.regulations} label="法规条款" />
      </div>
      <h3 className={styles["sub-title"]}>风险等级分布</h3>
      <div className={styles["bar-group"]}>
        {s.riskLevels.map((l) => (
          <BarRow
            key={l.level}
            label={
              l.level === "高"
                ? "🔴 高风险"
                : l.level === "中"
                  ? "🟡 中风险"
                  : "🟢 低风险"
            }
            count={l.count}
            max={Math.max(...s.riskLevels.map((x) => x.count), 1)}
            color={
              l.level === "高"
                ? "#e05252"
                : l.level === "中"
                  ? "#e6a23c"
                  : "#3fa74c"
            }
          />
        ))}
      </div>
      <h3 className={styles["sub-title"]}>作业覆盖的风险类型</h3>
      <div className={styles["bar-group"]}>
        {topCategories(s.byCategory).map((c) => (
          <BarRow key={c.category} label={c.category} count={c.count} max={s.byCategory[0]?.count || 1} />
        ))}
      </div>
    </section>
  );
}

/** 培训考试板块 */
function ExamSection(props: {
  stats: ReturnType<typeof examStats>;
  records: ReturnType<typeof useExamStore.getState>["records"];
}) {
  const { stats: s, records } = props;
  const [showTable, setShowTable] = useState(false);

  return (
    <section className={styles.section}>
      <SectionHead
        title="培训考试"
        action={{ label: "去考试", path: "/exam" }}
      />
      {s.attempts === 0 ? (
        <div className={styles.empty}>
          还没人考过试。去「培训考试」考一回，成绩就在这里记着。
        </div>
      ) : (
        <>
          <div className={styles["stat-grid"]}>
            <StatTile value={s.attempts} label="考了几回" />
            <StatTile value={`${Math.round(s.passRate * 100)}%`} label="合格率" tone={s.passRate >= 0.8 ? "good" : undefined} />
            <StatTile value={`${Math.round(s.avgRatio * 100)}分`} label="平均分" />
            <StatTile value={s.bestScore * 100 >= 80 ? "优秀" : s.bestScore * 100 >= 60 ? "还行" : "加把劲"} label="最好成绩" />
          </div>
          {s.latest && (
            <div className={styles["latest-row"]}>
              最近一次：
              <span className={clsx(s.latest.passed && styles["text-good"], !s.latest.passed && styles["text-danger"])}>
                {s.latest.passed ? "合格" : "没考过"}
              </span>
              （{s.latest.score}/{s.latest.total} 分）
            </div>
          )}
          <button
            className={styles["detail-btn"]}
            onClick={() => setShowTable((v) => !v)}
          >
            {showTable ? "收起成绩单" : "看成绩单"}
          </button>
          {showTable && (
            <div className={styles["table-wrap"]}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>时间</th>
                    <th>分数</th>
                    <th>结果</th>
                  </tr>
                </thead>
                <tbody>
                  {records.slice(0, 10).map((r, i) => (
                    <tr key={i}>
                      <td>{formatTime(r.date)}</td>
                      <td>
                        {r.score}/{r.total}
                      </td>
                      <td>{r.passed ? "✅ 合格" : "❌ 没考过"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** 班前会板块 */
function MeetingSection(props: { stats: ReturnType<typeof meetingStats> }) {
  const { stats: s } = props;
  return (
    <section className={styles.section}>
      <SectionHead
        title="班前会"
        action={{ label: "去开会", path: "/meeting" }}
      />
      {s.total === 0 ? (
        <div className={styles.empty}>
          还没开过班前会。开工前开个会、讲清楚风险，工人心里才有底。
        </div>
      ) : (
        <>
          <div className={styles["stat-grid"]}>
            <StatTile value={s.total} label="开过几次" />
            <StatTile value={s.risksTold} label="讲过多少风险" />
            <StatTile value={s.remindersTold} label="讲过多少提醒" />
            <StatTile value="📋" label="班次台账" />
          </div>
          <h3 className={styles["sub-title"]}>哪个班的会开得多</h3>
          <div className={styles["bar-group"]}>
            {s.byShift.map((x) => (
              <BarRow
                key={x.shift}
                label={x.shift}
                count={x.count}
                max={Math.max(...s.byShift.map((v) => v.count), 1)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** 统计大数字块 */
function StatTile(props: {
  value: number | string;
  label: string;
  tone?: "good" | "danger";
}) {
  return (
    <div className={styles["stat-tile"]}>
      <div
        className={clsx(
          styles["stat-value"],
          props.tone === "good" && styles["tone-good"],
          props.tone === "danger" && styles["tone-danger"],
        )}
      >
        {props.value}
      </div>
      <div className={styles["stat-label"]}>{props.label}</div>
    </div>
  );
}

/** 条形行：单色条 + 文字标签 + 数值（不依赖颜色区分，色弱可用） */
function BarRow(props: {
  label: string;
  count: number;
  max: number;
  color?: string;
}) {
  const pct = props.max > 0 ? Math.round((props.count / props.max) * 100) : 0;
  return (
    <div className={styles["bar-row"]}>
      <span className={styles["bar-label"]}>{props.label}</span>
      <div className={styles["bar-track"]}>
        <div
          className={styles["bar-fill"]}
          style={{
            width: `${Math.max(pct, props.count > 0 ? 4 : 0)}%`,
            background: props.color,
          }}
          title={`${props.label}：${props.count}`}
        />
      </div>
      <span className={styles["bar-value"]}>{props.count}</span>
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
