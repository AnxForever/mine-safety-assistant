// 安全看板 - 统计纯函数
// 输入各模块数据数组，输出看板统计数据（不直接依赖 store，便于单元测试）

import {
  HazardRecord,
  HazardLevel,
  HazardStatus,
  isOverdue,
} from "../store/hazard";
import { ExamRecord } from "../store/exam";
import { PreShiftMeeting, Shift } from "../store/meeting";
import {
  AccidentCase,
  RegulationItem,
  RiskItem,
  StandardOperation,
} from "../knowledge";

export interface HazardStats {
  total: number;
  /** 已销号 */
  closed: number;
  /** 整改中 */
  rectifying: number;
  /** 待整改 */
  waiting: number;
  /** 待验收 */
  verifying: number;
  /** 超期未销号 */
  overdue: number;
  /** 重大隐患 */
  major: number;
  /** 闭环率 0~1 */
  closeRate: number;
  byStatus: { status: string; count: number }[];
  byLevel: { level: string; count: number }[];
  byCategory: { category: string; count: number }[];
}

export function hazardStats(
  hazards: HazardRecord[],
  now = Date.now(),
): HazardStats {
  const count = (fn: (h: HazardRecord) => boolean) => hazards.filter(fn).length;

  const byStatus: { status: string; count: number }[] = (
    ["待整改", "整改中", "待验收", "已销号"] as HazardStatus[]
  ).map((status) => ({ status, count: count((h) => h.status === status) }));

  const byLevel: { level: string; count: number }[] = (
    ["重大", "一般"] as HazardLevel[]
  ).map((level) => ({ level, count: count((h) => h.level === level) }));

  const byCategoryMap = new Map<string, number>();
  for (const h of hazards) {
    byCategoryMap.set(h.category, (byCategoryMap.get(h.category) ?? 0) + 1);
  }
  const byCategory = [...byCategoryMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([category, n]) => ({ category, count: n }));

  const closed = count((h) => h.status === "已销号");

  return {
    total: hazards.length,
    closed,
    rectifying: count((h) => h.status === "整改中"),
    waiting: count((h) => h.status === "待整改"),
    verifying: count((h) => h.status === "待验收"),
    overdue: count((h) => isOverdue(h, now)),
    major: count((h) => h.level === "重大"),
    closeRate: hazards.length ? closed / hazards.length : 0,
    byStatus,
    byLevel,
    byCategory,
  };
}

export interface KnowledgeStats {
  operations: number;
  risks: number;
  cases: number;
  regulations: number;
  riskLevels: { level: string; count: number }[];
  byCategory: { category: string; count: number }[];
}

export function knowledgeStats(
  operations: StandardOperation[],
  risks: RiskItem[],
  cases: AccidentCase[],
  regulations: RegulationItem[],
): KnowledgeStats {
  const riskLevels = (["高", "中", "低"] as const).map((level) => ({
    level,
    count: risks.filter((r) => r.level === level).length,
  }));

  const byCategoryMap = new Map<string, number>();
  for (const op of operations) {
    for (const cat of op.categories) {
      byCategoryMap.set(cat, (byCategoryMap.get(cat) ?? 0) + 1);
    }
  }
  const byCategory = [...byCategoryMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([category, count]) => ({ category, count }));

  return {
    operations: operations.length,
    risks: risks.length,
    cases: cases.length,
    regulations: regulations.length,
    riskLevels,
    byCategory,
  };
}

export interface ExamStats {
  attempts: number;
  passedCount: number;
  passRate: number;
  /** 平均得分率 0~1 */
  avgRatio: number;
  bestScore: number;
  latest: ExamRecord | null;
}

export function examStats(records: ExamRecord[]): ExamStats {
  if (records.length === 0) {
    return {
      attempts: 0,
      passedCount: 0,
      passRate: 0,
      avgRatio: 0,
      bestScore: 0,
      latest: null,
    };
  }
  const totalRatio = records.reduce((s, r) => s + r.score / r.total, 0);
  return {
    attempts: records.length,
    passedCount: records.filter((r) => r.passed).length,
    passRate: records.filter((r) => r.passed).length / records.length,
    avgRatio: totalRatio / records.length,
    bestScore: Math.max(...records.map((r) => r.score / r.total)),
    latest: records[0],
  };
}

export interface MeetingStats {
  total: number;
  risksTold: number;
  remindersTold: number;
  byShift: { shift: string; count: number }[];
}

export function meetingStats(meetings: PreShiftMeeting[]): MeetingStats {
  const byShift: { shift: string; count: number }[] = (
    ["早班", "中班", "夜班"] as Shift[]
  ).map((shift) => ({
    shift,
    count: meetings.filter((m) => m.shift === shift).length,
  }));

  return {
    total: meetings.length,
    risksTold: meetings.reduce((s, m) => s + m.risks.length, 0),
    remindersTold: meetings.reduce((s, m) => s + m.reminders.length, 0),
    byShift,
  };
}

export interface TrendDay {
  /** "8-03" 格式日期标签 */
  date: string;
  /** 星期几 */
  weekday: string;
  /** 当天新登记隐患数 */
  added: number;
  /** 当天销号数 */
  closed: number;
}

/** 近 7 天隐患办理趋势（按天聚合新增登记与销号，供看板折线图） */
export function hazardTrend7d(
  hazards: HazardRecord[],
  now = Date.now(),
): TrendDay[] {
  const week = "日一二三四五六";
  const days: TrendDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const start = d.getTime();
    const end = start + 86400000;
    const inRange = (t: number | undefined) =>
      t !== undefined && t >= start && t < end;
    days.push({
      date: `${d.getMonth() + 1}-${String(d.getDate()).padStart(2, "0")}`,
      weekday: `周${week[d.getDay()]}`,
      added: hazards.filter((h) => inRange(h.createdAt)).length,
      closed: hazards.filter((h) => inRange(h.verifiedAt)).length,
    });
  }
  return days;
}

/** 分类统计取前 N 项，其余折叠为"其他" */
export function topCategories(
  byCategory: { category: string; count: number }[],
  topN = 6,
): { category: string; count: number }[] {
  if (byCategory.length <= topN) return byCategory;
  const top = byCategory.slice(0, topN);
  const rest = byCategory.slice(topN).reduce((s, c) => s + c.count, 0);
  return [...top, { category: "其他", count: rest }];
}
