// 班前会管理 store
// 班前会：开工前由班组长主持，点名、讲当班任务、讲风险、交代注意事项
// 与知识库联动：选择标准作业后自动带出风险和大白话提醒，让"讲风险"有据可依
//
// 注意：与 hazard store 同样刻意不依赖 ../utils/store，保持模块独立可测试

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { StoreKey } from "../constant";
import { nanoid } from "nanoid";
import { getStandardOperation, searchStandardOperations } from "../knowledge";

export type Shift = "早班" | "中班" | "夜班";

export interface PreShiftMeeting {
  id: string;
  /** 记录编号，如 MJ-20260803-早班-001 */
  no: string;
  /** 开会日期 "2026-08-03" */
  date: string;
  shift: Shift;
  /** 班组 */
  team: string;
  /** 当班任务 */
  task: string;
  /** 关联的标准作业 id */
  operationId?: string;
  /** 风险要点（来自知识库或手工补充） */
  risks: string[];
  /** 大白话提醒（来自知识库或手工补充） */
  reminders: string[];
  /** 补充注意事项 */
  notes: string;
  /** 出勤情况 */
  attended: string;
  /** 主持人（班组长） */
  host: string;
  createdAt: number;
}

/** 由标准作业生成班前会风险与提醒内容 */
export function buildMeetingContent(operationId: string): {
  risks: string[];
  reminders: string[];
} {
  const op = getStandardOperation(operationId);
  if (!op) return { risks: [], reminders: [] };
  return {
    risks: op.risks.map((r) => `${r.name}（${r.level}风险）：${r.consequence}`),
    reminders: [...op.plainReminders],
  };
}

/** 班前会编号，如 MJ-20260803-早班-001（日期用紧凑格式，与隐患编号风格一致） */
export function nextMeetingNo(
  meetings: PreShiftMeeting[],
  date: string,
  shift: Shift,
): string {
  const compact = date.replace(/-/g, "");
  const prefix = `MJ-${compact}-${shift}-`;
  const count = meetings.filter((m) => m.no.startsWith(prefix)).length;
  return `${prefix}${String(count + 1).padStart(3, "0")}`;
}

/** 今天某班是否已开过班前会 */
export function hasMeetingToday(
  meetings: PreShiftMeeting[],
  date: string,
  shift: Shift,
): boolean {
  return meetings.some((m) => m.date === date && m.shift === shift);
}

/** 今天最新的一条班前会 */
export function getTodayMeeting(
  meetings: PreShiftMeeting[],
  date: string,
): PreShiftMeeting | undefined {
  return meetings
    .filter((m) => m.date === date)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
}

/** 按关键词搜索可带出风险的标准作业（供班前会选作业用） */
export function searchOperationsForMeeting(keyword: string) {
  return searchStandardOperations(keyword).slice(0, 6);
}

interface MeetingStoreState {
  meetings: PreShiftMeeting[];
}

interface MeetingStoreActions {
  addMeeting(input: {
    date: string;
    shift: Shift;
    team: string;
    task: string;
    operationId?: string;
    risks: string[];
    reminders: string[];
    notes: string;
    attended: string;
    host: string;
  }): PreShiftMeeting;
  deleteMeeting(id: string): void;
  clearAll(): void;
  get(id: string): PreShiftMeeting | undefined;
}

export const useMeetingStore = create<MeetingStoreState & MeetingStoreActions>()(
  persist(
    (set, get) => ({
      meetings: [],

      addMeeting(input) {
        const now = Date.now();
        const record: PreShiftMeeting = {
          id: nanoid(),
          no: nextMeetingNo(get().meetings, input.date, input.shift),
          createdAt: now,
          ...input,
        };
        set({ meetings: [record, ...get().meetings] });
        return record;
      },

      deleteMeeting(id) {
        set({ meetings: get().meetings.filter((m) => m.id !== id) });
      },

      clearAll() {
        set({ meetings: [] });
      },

      get(id) {
        return get().meetings.find((m) => m.id === id);
      },
    }),
    {
      name: StoreKey.Meeting,
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
