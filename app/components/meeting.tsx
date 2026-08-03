"use client";

import { useMemo, useState } from "react";
import styles from "./meeting.module.scss";
import clsx from "clsx";
import { PageShell, PLATFORM_LINKS } from "./page-shell";
import {
  buildMeetingContent,
  getTodayMeeting,
  PreShiftMeeting,
  searchOperationsForMeeting,
  Shift,
  useMeetingStore,
} from "../store/meeting";
import { StandardOperation } from "../knowledge";

const SHIFTS: Shift[] = ["早班", "中班", "夜班"];

function todayStr(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function MeetingPage() {
  const [showForm, setShowForm] = useState(false);

  return (
    <PageShell
      title="班前会"
      subtitle="开工前，把风险讲明白"
      quickLinks={PLATFORM_LINKS}
      extra={
        <button
          className={styles["add-btn"]}
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "收起" : "+ 开班前会"}
        </button>
      }
    >
      {showForm && <MeetingForm onDone={() => setShowForm(false)} />}

      <TodayCard />
      <MeetingList />
    </PageShell>
  );
}

/** 今天的状态卡：开了没有 */
function TodayCard() {
  const meetings = useMeetingStore((s) => s.meetings);
  const today = getTodayMeeting(meetings, todayStr());

  return (
    <div className={styles["today-card"]}>
      {today ? (
        <div className={styles["today-info"]}>
          <div className={styles["today-title"]}>
            ✅ 今天的班前会开过了（{today.shift}）
          </div>
          <div className={styles["today-meta"]}>
            <span>{today.no}</span>
            <span>{today.team}</span>
            <span>讲风险 {today.risks.length} 条</span>
          </div>
          <div className={styles["today-task"]}>今天干啥活：{today.task}</div>
          {today.reminders.length > 0 && (
            <div className={styles["today-reminders"]}>
              {today.reminders.slice(0, 2).map((r, i) => (
                <div key={i}>💬 {r}</div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className={styles["today-empty"]}>
          今天还没开班前会。
          <br />
          开工前把风险和注意事项讲清楚，工人心里才有底。
        </div>
      )}
    </div>
  );
}

/** 开会表单 */
function MeetingForm(props: { onDone: () => void }) {
  const addMeeting = useMeetingStore((s) => s.addMeeting);
  const [team, setTeam] = useState("");
  const [shift, setShift] = useState<Shift>("早班");
  const [host, setHost] = useState("");
  const [task, setTask] = useState("");
  const [keyword, setKeyword] = useState("");
  const [operationId, setOperationId] = useState<string | undefined>();
  const [risks, setRisks] = useState<string[]>([]);
  const [reminders, setReminders] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [attended, setAttended] = useState("");

  const matches = useMemo(() => {
    const kw = keyword.trim();
    if (kw.length < 2) return [];
    return searchOperationsForMeeting(kw);
  }, [keyword]);

  const pickOperation = (op: StandardOperation) => {
    const content = buildMeetingContent(op.id);
    setOperationId(op.id);
    setRisks(content.risks);
    setReminders(content.reminders);
    setKeyword("");
  };

  const submit = () => {
    if (!task.trim()) return;
    addMeeting({
      date: todayStr(),
      shift,
      team: team.trim() || "没写班组",
      task: task.trim(),
      operationId,
      risks,
      reminders,
      notes: notes.trim(),
      attended: attended.trim(),
      host: host.trim() || "没写主持人",
    });
    props.onDone();
  };

  return (
    <div className={styles.form}>
      <div className={styles["form-row"]}>
        <div className={styles["form-half"]}>
          <label className={styles["form-label"]}>哪个班组？</label>
          <input
            className={styles["form-input"]}
            placeholder="比如：机电二队"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
          />
        </div>
        <div className={styles["form-half"]}>
          <label className={styles["form-label"]}>哪一班？</label>
          <div className={styles.chips}>
            {SHIFTS.map((s) => (
              <button
                key={s}
                className={clsx(styles.chip, shift === s && styles["chip-active"])}
                onClick={() => setShift(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles["form-row"]}>
        <div className={styles["form-half"]}>
          <label className={styles["form-label"]}>谁主持？（班长）</label>
          <input
            className={styles["form-input"]}
            placeholder="比如：老李"
            value={host}
            onChange={(e) => setHost(e.target.value)}
          />
        </div>
        <div className={styles["form-half"]}>
          <label className={styles["form-label"]}>出勤情况</label>
          <input
            className={styles["form-input"]}
            placeholder="比如：出勤8人，1人请病假"
            value={attended}
            onChange={(e) => setAttended(e.target.value)}
          />
        </div>
      </div>

      <label className={styles["form-label"]}>今天干啥活？</label>
      <input
        className={styles["form-input"]}
        placeholder="比如：检修主通风机 / 放炮作业"
        value={task}
        onChange={(e) => {
          setTask(e.target.value);
          setKeyword(e.target.value);
        }}
      />

      {matches.length > 0 && (
        <div className={styles["op-picker"]}>
          <div className={styles["op-picker-title"]}>
            从标准作业库里找到这些活，点一个自动带出风险：
          </div>
          {matches.map((op) => (
            <button
              key={op.id}
              className={styles["op-item"]}
              onClick={() => {
                pickOperation(op);
                setTask(op.title);
              }}
            >
              {op.title}
              <span className={styles["op-position"]}>{op.position}</span>
            </button>
          ))}
        </div>
      )}

      {risks.length > 0 && (
        <div className={styles["picked-block"]}>
          <div className={styles["picked-title"]}>
            ⚠️ 要讲的风险（{risks.length} 条）
          </div>
          {risks.map((r, i) => (
            <div key={i} className={styles["picked-item"]}>
              {r}
              <button
                className={styles["picked-del"]}
                onClick={() => setRisks(risks.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {reminders.length > 0 && (
        <div className={styles["picked-block"]}>
          <div className={styles["picked-title"]}>
            💬 要记住的几句（讲给工人听）
          </div>
          {reminders.map((r, i) => (
            <div key={i} className={styles["picked-item"]}>
              {r}
              <button
                className={styles["picked-del"]}
                onClick={() => setReminders(reminders.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <label className={styles["form-label"]}>还有啥要交代的？（安全注意事项）</label>
      <textarea
        className={styles["form-input"]}
        rows={2}
        placeholder="比如：今天顶板条件不好，干活先敲帮问顶；天气热，多喝水防中暑"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      <button
        className={styles["submit-btn"]}
        disabled={!task.trim()}
        onClick={submit}
      >
        开完会，记下来
      </button>
    </div>
  );
}

/** 历史班前会列表 */
function MeetingList() {
  const meetings = useMeetingStore((s) => s.meetings);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (meetings.length === 0) {
    return null;
  }

  return (
    <div className={styles["meeting-list"]}>
      <div className={styles["list-title"]}>以前的班前会</div>
      {meetings.map((m) => (
        <MeetingCard
          key={m.id}
          meeting={m}
          expanded={expandedId === m.id}
          onToggle={() => setExpandedId(expandedId === m.id ? null : m.id)}
        />
      ))}
    </div>
  );
}

function MeetingCard(props: {
  meeting: PreShiftMeeting;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { meeting: m, expanded, onToggle } = props;

  return (
    <div className={clsx(styles.card, expanded && styles["card-open"])}>
      <div className={styles["card-head"]} onClick={onToggle}>
        <div className={styles["card-top"]}>
          <span className={styles["card-no"]}>{m.no}</span>
          <span className={styles.tag}>{m.shift}</span>
          <span className={styles["card-team"]}>{m.team}</span>
        </div>
        <div className={styles["card-task"]}>{m.task}</div>
        <div className={styles["card-meta"]}>
          <span>主持：{m.host}</span>
          <span>风险 {m.risks.length} 条 · 提醒 {m.reminders.length} 条</span>
          <span className={styles["card-date"]}>{m.date}</span>
        </div>
      </div>

      {expanded && (
        <div className={styles["card-detail"]}>
          {m.risks.length > 0 && (
            <>
              <h3>⚠️ 讲的风险</h3>
              <ul>
                {m.risks.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}
          {m.reminders.length > 0 && (
            <>
              <h3>💬 要记住的几句</h3>
              <ul>
                {m.reminders.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}
          {m.notes && (
            <>
              <h3>📝 交代的注意事项</h3>
              <p>{m.notes}</p>
            </>
          )}
          {m.attended && (
            <>
              <h3>👥 出勤</h3>
              <p>{m.attended}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
