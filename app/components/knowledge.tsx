"use client";

import { useMemo, useState } from "react";
import styles from "./knowledge.module.scss";
import clsx from "clsx";
import { PageShell, PLATFORM_LINKS } from "./page-shell";
import {
  getAllAccidentCases,
  getAllRegulations,
  getAllStandardOperations,
  searchAccidentCases,
  searchRegulations,
  searchStandardOperations,
} from "../knowledge";
import type {
  AccidentCase,
  RegulationItem,
  RiskCategory,
  RiskLevel,
  StandardOperation,
} from "../knowledge";

const RISK_CATEGORIES: RiskCategory[] = [
  "瓦斯",
  "水害",
  "顶板",
  "火灾",
  "粉尘",
  "机电",
  "运输",
  "爆破",
  "高处坠落",
  "其他",
];

const LEVEL_TEXT: Record<RiskLevel, string> = {
  高: "🔴高风险",
  中: "🟡中风险",
  低: "🟢低风险",
};

type Tab = "ops" | "cases" | "regs";

export function KnowledgePage() {
  const [tab, setTab] = useState<Tab>("ops");

  return (
    <PageShell
      title="风险辨识查询"
      subtitle="查作业 · 看风险 · 学案例 · 依法规"
      quickLinks={PLATFORM_LINKS}
    >
      <div className={styles.tabs}>
        <button
          className={clsx(styles["tab-btn"], tab === "ops" && styles.active)}
          onClick={() => setTab("ops")}
        >
          标准作业
        </button>
        <button
          className={clsx(styles["tab-btn"], tab === "cases" && styles.active)}
          onClick={() => setTab("cases")}
        >
          事故案例
        </button>
        <button
          className={clsx(styles["tab-btn"], tab === "regs" && styles.active)}
          onClick={() => setTab("regs")}
        >
          法规条款
        </button>
      </div>

      {tab === "ops" && <OpsTab />}
      {tab === "cases" && <CasesTab />}
      {tab === "regs" && <RegsTab />}
    </PageShell>
  );
}

/** 标准作业：搜索 + 类型筛选 + 卡片详情 */
function OpsTab() {
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState<RiskCategory | "全部">("全部");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const ops = useMemo(() => {
    let list = keyword
      ? searchStandardOperations(keyword)
      : getAllStandardOperations();
    if (category !== "全部") {
      list = list.filter((op) => op.categories.includes(category));
    }
    return list;
  }, [keyword, category]);

  return (
    <div className={styles["tab-content"]}>
      <div className={styles["filter-bar"]}>
        <input
          className={styles.search}
          placeholder="搜索作业，如：放炮 / 皮带 / 通风机"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <div className={styles.chips}>
          <button
            className={clsx(
              styles.chip,
              category === "全部" && styles["chip-active"],
            )}
            onClick={() => setCategory("全部")}
          >
            全部
          </button>
          {RISK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={clsx(
                styles.chip,
                category === cat && styles["chip-active"],
              )}
              onClick={() => setCategory(category === cat ? "全部" : cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {ops.length === 0 && <div className={styles.empty}>未找到相关作业</div>}

      {ops.map((op) => (
        <OpCard
          key={op.id}
          op={op}
          expanded={expandedId === op.id}
          onToggle={() => setExpandedId(expandedId === op.id ? null : op.id)}
        />
      ))}
    </div>
  );
}

function OpCard(props: {
  op: StandardOperation;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { op, expanded, onToggle } = props;
  const riskCount = (level: RiskLevel) =>
    op.risks.filter((r) => r.level === level).length;

  return (
    <div className={clsx(styles.card, expanded && styles["card-open"])}>
      <div className={styles["card-head"]} onClick={onToggle}>
        <div className={styles["card-title"]}>
          <span className={styles["card-name"]}>{op.title}</span>
          <span className={styles["card-position"]}>{op.position}</span>
        </div>
        <div className={styles["card-meta"]}>
          {op.approval && (
            <span
              className={styles["approval-badge"]}
              title={`${op.approval.ticket}：${op.approval.department} · ${op.approval.leadTime} · ${op.approval.validity}`}
            >
              需办票
            </span>
          )}
          {op.categories.map((cat) => (
            <span key={cat} className={styles.tag}>
              {cat}
            </span>
          ))}
          <span className={styles["risk-summary"]}>
            🔴{riskCount("高")} · 🟡{riskCount("中")} · 🟢{riskCount("低")}
          </span>
        </div>
      </div>

      {expanded && (
        <div className={styles["card-detail"]}>
          {op.approval && (
            <>
              <h3>📋 作业审批</h3>
              <div className={styles["approval-card"]}>
                <div className={styles["approval-row"]}>
                  <span className={styles["approval-label"]}>作业票</span>
                  <span className={styles["approval-value"]}>
                    {op.approval.ticket}
                  </span>
                </div>
                <div className={styles["approval-row"]}>
                  <span className={styles["approval-label"]}>审批部门</span>
                  <span className={styles["approval-value"]}>
                    {op.approval.department}
                  </span>
                </div>
                <div className={styles["approval-row"]}>
                  <span className={styles["approval-label"]}>提前办理</span>
                  <span className={styles["approval-value"]}>
                    {op.approval.leadTime}
                  </span>
                </div>
                <div className={styles["approval-row"]}>
                  <span className={styles["approval-label"]}>有效期</span>
                  <span className={styles["approval-value"]}>
                    {op.approval.validity}
                  </span>
                </div>
              </div>
            </>
          )}
          <h3>⚠️ 风险辨识</h3>
          <table className={styles["risk-table"]}>
            <thead>
              <tr>
                <th>序号</th>
                <th>风险项</th>
                <th>类型</th>
                <th>等级</th>
                <th>可能后果</th>
              </tr>
            </thead>
            <tbody>
              {op.risks.map((r, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{r.name}</td>
                  <td>{r.category}</td>
                  <td className={styles[`level-${r.level}`]}>
                    {LEVEL_TEXT[r.level]}
                  </td>
                  <td>{r.consequence}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3>🛠️ 安全措施</h3>
          {op.phases.map((p) => (
            <div key={p.phase} className={styles.phase}>
              <h4>{p.phase}</h4>
              <ol>
                {p.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          ))}

          <h3>💬 要记住的几句</h3>
          <ul className={styles.reminders}>
            {op.plainReminders.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>

          <h3>📖 法规依据</h3>
          <ul className={styles.regulations}>
            {op.regulations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** 事故案例：搜索 + 卡片详情 */
function CasesTab() {
  const [keyword, setKeyword] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const cases = useMemo(
    () => (keyword ? searchAccidentCases(keyword) : getAllAccidentCases()),
    [keyword],
  );

  return (
    <div className={styles["tab-content"]}>
      <div className={styles["filter-bar"]}>
        <input
          className={styles.search}
          placeholder="搜索案例，如：瓦斯 / 透水 / 冒顶"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      {cases.length === 0 && <div className={styles.empty}>未找到相关案例</div>}

      {cases.map((c) => (
        <CaseCard
          key={c.id}
          caseItem={c}
          expanded={expandedId === c.id}
          onToggle={() => setExpandedId(expandedId === c.id ? null : c.id)}
        />
      ))}
    </div>
  );
}

function CaseCard(props: {
  caseItem: AccidentCase;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { caseItem: c, expanded, onToggle } = props;

  return (
    <div className={clsx(styles.card, expanded && styles["card-open"])}>
      <div className={styles["card-head"]} onClick={onToggle}>
        <div className={styles["card-title"]}>
          <span className={styles["card-name"]}>{c.title}</span>
        </div>
        <div className={styles["card-meta"]}>
          <span className={styles.tag}>{c.category}事故</span>
        </div>
      </div>

      {expanded && (
        <div className={styles["card-detail"]}>
          <h3>📍 事故场景</h3>
          <p>{c.scene}</p>
          <h3>📝 事故经过</h3>
          <p>{c.process}</p>
          <h3>🔍 事故原因</h3>
          <ol>
            {c.causes.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ol>
          <h3>✅ 教训与防范</h3>
          <ol>
            {c.lessons.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ol>
          <h3>📖 法规依据</h3>
          <ul className={styles.regulations}>
            {c.regulations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** 法规条款：搜索 + 列表 */
function RegsTab() {
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState<RiskCategory | "全部">("全部");

  const regs = useMemo(() => {
    let list: RegulationItem[] = keyword
      ? searchRegulations(keyword)
      : getAllRegulations();
    if (category !== "全部") {
      list = list.filter((r) => r.categories.includes(category));
    }
    return list;
  }, [keyword, category]);

  return (
    <div className={styles["tab-content"]}>
      <div className={styles["filter-bar"]}>
        <input
          className={styles.search}
          placeholder="搜索条款，如：瓦斯浓度 / 停送电"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <div className={styles.chips}>
          {(["全部", ...RISK_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              className={clsx(
                styles.chip,
                category === cat && styles["chip-active"],
              )}
              onClick={() =>
                setCategory(cat === "全部" ? "全部" : (cat as RiskCategory))
              }
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {regs.length === 0 && <div className={styles.empty}>未找到相关条款</div>}

      {regs.map((r) => (
        <div key={r.id} className={styles["reg-card"]}>
          <div className={styles["reg-head"]}>
            <span className={styles["reg-name"]}>{r.name}</span>
            <span className={styles["reg-clause"]}>{r.clause}</span>
          </div>
          <p className={styles["reg-content"]}>{r.content}</p>
          <div className={styles["card-meta"]}>
            {r.categories.map((cat) => (
              <span key={cat} className={styles.tag}>
                {cat}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
