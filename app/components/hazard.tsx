"use client";

import { useMemo, useState } from "react";
import styles from "./hazard.module.scss";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { PageShell, PLATFORM_LINKS } from "./page-shell";
import { Path, PENDING_PROMPT_KEY } from "../constant";
import {
  HazardCategory,
  HazardRecord,
  HazardStatus,
  isOverdue,
  overdueDays,
  useHazardStore,
} from "../store/hazard";

const CATEGORIES: HazardCategory[] = [
  "瓦斯",
  "水害",
  "顶板",
  "火灾",
  "粉尘",
  "机电",
  "运输",
  "爆破",
  "其他",
];

const STATUS_TABS: { key: HazardStatus | "全部"; label: string }[] = [
  { key: "全部", label: "全部" },
  { key: "待整改", label: "还没人改" },
  { key: "整改中", label: "正在改" },
  { key: "待验收", label: "等验收" },
  { key: "已销号", label: "办完了" },
];

const STATUS_LABEL: Record<HazardStatus, string> = {
  待整改: "还没人改",
  整改中: "正在改",
  待验收: "等验收",
  已销号: "办完了 ✅",
};

export function HazardPage() {
  const [showForm, setShowForm] = useState(false);

  return (
    <PageShell
      title="隐患闭环"
      subtitle="发现 → 整改 → 验收，一件事儿办到底"
      quickLinks={PLATFORM_LINKS}
      extra={
        <button
          className={styles["add-btn"]}
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "收起" : "+ 发现隐患"}
        </button>
      }
    >
      {showForm && <AddForm onDone={() => setShowForm(false)} />}

      <HazardList />
    </PageShell>
  );
}

/** 带着隐患描述去问 AI：跳到聊天页并自动用安全专家开新会话发送 */
function askAiAboutHazard(
  h: HazardRecord,
  navigate: ReturnType<typeof useNavigate>,
) {
  localStorage.setItem(
    PENDING_PROMPT_KEY,
    `我们矿上发现了这么个隐患：${h.description}（地点：${h.location}，${h.level}隐患）。你帮看看这问题咋整：该谁管、先干啥、要注意啥，用大白话说。`,
  );
  navigate(Path.Chat);
}

/** 登记表单：发现隐患，赶紧记上 */
function AddForm(props: { onDone: () => void }) {
  const addHazard = useHazardStore((s) => s.addHazard);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<HazardCategory>("机电");
  const [level, setLevel] = useState<"一般" | "重大">("一般");
  const [finder, setFinder] = useState("");

  const submit = () => {
    if (!description.trim()) return;
    addHazard({
      description: description.trim(),
      location: location.trim() || "没写地点",
      category,
      level,
      finder: finder.trim() || "匿名",
    });
    props.onDone();
  };

  return (
    <div className={styles.form}>
      <label className={styles["form-label"]}>发现了啥问题？（必填）</label>
      <textarea
        className={styles["form-input"]}
        rows={2}
        placeholder="比如：皮带托辊坏了3个 / 顶板有裂缝掉渣 / 瓦斯探头被煤灰糊住了"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <label className={styles["form-label"]}>在哪个地方？</label>
      <input
        className={styles["form-input"]}
        placeholder="比如：南二采区回风巷500米处"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      />
      <label className={styles["form-label"]}>是哪一类问题？</label>
      <div className={styles.chips}>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            className={clsx(styles.chip, category === c && styles["chip-active"])}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <label className={styles["form-label"]}>严重不严重？</label>
      <div className={styles["level-row"]}>
        <button
          className={clsx(styles["level-btn"], level === "一般" && styles.active)}
          onClick={() => setLevel("一般")}
        >
          🟡 一般
          <span className={styles["level-hint"]}>能当场改的，别拖到明天</span>
        </button>
        <button
          className={clsx(
            styles["level-btn"],
            styles["level-major"],
            level === "重大" && styles.active,
          )}
          onClick={() => setLevel("重大")}
        >
          🔴 重大
          <span className={styles["level-hint"]}>得停产处理的大事，马上喊人</span>
        </button>
      </div>
      <label className={styles["form-label"]}>谁发现的？</label>
      <input
        className={styles["form-input"]}
        placeholder="写个名字，不写也行"
        value={finder}
        onChange={(e) => setFinder(e.target.value)}
      />
      <button
        className={styles["submit-btn"]}
        disabled={!description.trim()}
        onClick={submit}
      >
        记上，喊人整改
      </button>
    </div>
  );
}

/** 隐患列表：按状态过滤 + 卡片操作 */
function HazardList() {
  const hazards = useHazardStore((s) => s.hazards);
  const [tab, setTab] = useState<HazardStatus | "全部">("全部");

  const filtered = useMemo(
    () => (tab === "全部" ? hazards : hazards.filter((h) => h.status === tab)),
    [hazards, tab],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { 全部: hazards.length };
    for (const h of hazards) c[h.status] = (c[h.status] ?? 0) + 1;
    return c;
  }, [hazards]);

  return (
    <div className={styles["list-wrap"]}>
      <div className={styles["status-tabs"]}>
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            className={clsx(
              styles["status-tab"],
              tab === t.key && styles.active,
            )}
            onClick={() => setTab(t.key)}
          >
            {t.label} ({counts[t.key] ?? 0})
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className={styles.empty}>
          {tab === "全部"
            ? "没有还没办的隐患，这就是最好的消息。发现了啥问题，顺手记一笔。"
            : "这一栏现在是空的"}
        </div>
      )}

      {filtered.map((h) => (
        <HazardCard key={h.id} record={h} />
      ))}
    </div>
  );
}

function HazardCard(props: { record: HazardRecord }) {
  const { record: h } = props;
  const [showRectifyForm, setShowRectifyForm] = useState(false);
  const navigate = useNavigate();

  const overdue = isOverdue(h, Date.now());
  const days = overdueDays(h, Date.now());

  return (
    <div
      className={clsx(
        styles.card,
        h.level === "重大" && styles["card-major"],
        overdue && styles["card-overdue"],
      )}
    >
      <div className={styles["card-head"]}>
        <div className={styles["card-top"]}>
          <span className={styles["card-no"]}>{h.no}</span>
          <span
            className={clsx(
              styles["level-badge"],
              h.level === "重大" && styles["level-badge-major"],
            )}
          >
            {h.level === "重大" ? "🔴 重大 · 得停产处理" : "🟡 一般"}
          </span>
          <span className={styles["status-badge"]}>
            {STATUS_LABEL[h.status]}
          </span>
        </div>
        <div className={styles["card-desc"]}>{h.description}</div>
        <div className={styles["card-meta"]}>
          <span className={styles.tag}>{h.category}</span>
          <span>📍 {h.location}</span>
          <span>
            发现人：{h.finder} · {formatTime(h.createdAt)}
          </span>
        </div>
        {overdue && (
          <div className={styles["overdue-banner"]}>
            ⚠️ 到日子了还没办完！超期 {days} 天，赶紧催一催
          </div>
        )}
        {h.deadline && h.status !== "已销号" && !overdue && (
          <div className={styles["deadline-hint"]}>
            整改期限：{formatTime(h.deadline)}
          </div>
        )}
        {h.rectifier && (
          <div className={styles["card-meta"]}>
            <span>
              整改人：{h.rectifier}
              {h.rectification ? ` · 咋改的：${h.rectification}` : ""}
            </span>
          </div>
        )}
        {h.verifier && (
          <div className={styles["card-meta"]}>
            <span>
              验收人：{h.verifier} · {formatTime(h.verifiedAt!)}
            </span>
          </div>
        )}
      </div>

      <div className={styles["card-actions"]}>
        {h.status !== "已销号" && (
          <button
            className={styles["action-btn"]}
            onClick={() => askAiAboutHazard(h, navigate)}
          >
            🤖 问 AI 咋办
          </button>
        )}
        {h.status === "待整改" && (
          <button
            className={styles["action-btn"]}
            onClick={() => setShowRectifyForm((v) => !v)}
          >
            {showRectifyForm ? "收起" : "我来改"}
          </button>
        )}
        {h.status === "整改中" && (
          <ReportVerifyButton id={h.id} />
        )}
        {h.status === "待验收" && (
          <>
            <VerifyPassButton id={h.id} />
            <button
              className={styles["action-btn"]}
              onClick={() => useHazardStore.getState().verifyReject(h.id)}
            >
              没改好，退回去
            </button>
          </>
        )}
      </div>

      {showRectifyForm && h.status === "待整改" && (
        <RectifyForm id={h.id} onDone={() => setShowRectifyForm(false)} />
      )}
    </div>
  );
}

/** 认领整改表单：谁改、咋改、几天内改完 */
function RectifyForm(props: { id: string; onDone: () => void }) {
  const startRectify = useHazardStore((s) => s.startRectify);
  const [rectifier, setRectifier] = useState("");
  const [rectification, setRectification] = useState("");
  const [days, setDays] = useState(3);

  const submit = () => {
    startRectify(props.id, {
      rectifier: rectifier.trim() || "没写名字",
      rectification: rectification.trim() || "没写措施",
      days,
    });
    props.onDone();
  };

  return (
    <div className={styles.form}>
      <label className={styles["form-label"]}>谁负责改？</label>
      <input
        className={styles["form-input"]}
        placeholder="比如：老李（机电二队）"
        value={rectifier}
        onChange={(e) => setRectifier(e.target.value)}
      />
      <label className={styles["form-label"]}>打算咋改？</label>
      <textarea
        className={styles["form-input"]}
        rows={2}
        placeholder="比如：换3个新托辊，检查周边托辊"
        value={rectification}
        onChange={(e) => setRectification(e.target.value)}
      />
      <label className={styles["form-label"]}>几天内改完？</label>
      <div className={styles.chips}>
        {[1, 3, 7, 15, 30].map((d) => (
          <button
            key={d}
            className={clsx(styles.chip, days === d && styles["chip-active"])}
            onClick={() => setDays(d)}
          >
            {d}天
          </button>
        ))}
      </div>
      <button
        className={styles["submit-btn"]}
        disabled={!rectification.trim()}
        onClick={submit}
      >
        接单，开始改
      </button>
    </div>
  );
}

function ReportVerifyButton(props: { id: string }) {
  const reportVerify = useHazardStore((s) => s.reportVerify);
  return (
    <button
      className={styles["action-btn"]}
      onClick={() => reportVerify(props.id)}
    >
      改完了，报验收
    </button>
  );
}

function VerifyPassButton(props: { id: string }) {
  const [showVerify, setShowVerify] = useState(false);
  const verifyPass = useHazardStore((s) => s.verifyPass);
  const [verifier, setVerifier] = useState("");

  if (!showVerify) {
    return (
      <button
        className={clsx(styles["action-btn"], styles["action-primary"])}
        onClick={() => setShowVerify(true)}
      >
        验收合格，销号
      </button>
    );
  }
  return (
    <div className={styles["verify-row"]}>
      <input
        className={styles["verify-input"]}
        placeholder="验收人名字"
        value={verifier}
        onChange={(e) => setVerifier(e.target.value)}
      />
      <button
        className={clsx(styles["action-btn"], styles["action-primary"])}
        onClick={() => {
          verifyPass(props.id, verifier.trim() || "没写名字");
        }}
      >
        确认销号
      </button>
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
