// 隐患闭环管理 store
// 状态流转：待整改 → 整改中 → 待验收 → 已销号（验收不合格退回整改中）
// 依据《安全生产事故隐患排查治理暂行规定》（安监总局令第16号）：
// 隐患分一般/重大两级，治理按"五定"（定措施、定责任人、定资金、定时间、定项目）闭环
//
// 注意：刻意不依赖 ../utils/store（其链路会引入 indexedDB / chat 等重依赖），
// 直接用 zustand + localStorage 持久化，保持模块独立可测试。

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { StoreKey } from "../constant";
import { nanoid } from "nanoid";

export type HazardLevel = "一般" | "重大";

export type HazardStatus = "待整改" | "整改中" | "待验收" | "已销号";

/** 隐患类型（沿用知识库风险分类） */
export type HazardCategory =
  | "瓦斯"
  | "水害"
  | "顶板"
  | "火灾"
  | "粉尘"
  | "机电"
  | "运输"
  | "爆破"
  | "其他";

export interface HazardRecord {
  id: string;
  /** 台账编号，如 HZ-20260803-001 */
  no: string;
  /** 发现的啥问题（口语化描述） */
  description: string;
  /** 在哪个地方 */
  location: string;
  category: HazardCategory;
  level: HazardLevel;
  /** 发现人 */
  finder: string;
  createdAt: number;
  status: HazardStatus;
  /** 整改责任人 */
  rectifier?: string;
  /** 整改措施 */
  rectification?: string;
  /** 整改期限（时间戳，超期未销号标红） */
  deadline?: number;
  /** 验收人 */
  verifier?: string;
  verifiedAt?: number;
}

export const DEFAULT_HAZARD_STATE = {
  hazards: [] as HazardRecord[],
};

export type HazardState = typeof DEFAULT_HAZARD_STATE;

/** 按当天计数生成台账编号，如 HZ-20260803-001 */
export function nextHazardNo(existing: HazardRecord[], now: number): string {
  const d = new Date(now);
  const ymd = [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("");
  const prefix = `HZ-${ymd}-`;
  const count = existing.filter((h) => h.no.startsWith(prefix)).length;
  return `${prefix}${String(count + 1).padStart(3, "0")}`;
}

/** 判断是否超期：已定整改期限且未销号且已过期限 */
export function isOverdue(h: HazardRecord, now: number): boolean {
  if (h.status === "已销号" || !h.deadline) return false;
  return now > h.deadline;
}

/** 计算超期天数（未超期返回 0） */
export function overdueDays(h: HazardRecord, now: number): number {
  if (!isOverdue(h, now)) return 0;
  return Math.max(1, Math.floor((now - h.deadline!) / 86400000));
}

interface HazardStoreState {
  hazards: HazardRecord[];
}

interface HazardStoreActions {
  addHazard(input: {
    description: string;
    location: string;
    category: HazardCategory;
    level: HazardLevel;
    finder: string;
  }): HazardRecord;
  startRectify(
    id: string,
    input: { rectifier: string; rectification: string; days: number },
  ): void;
  reportVerify(id: string): void;
  verifyPass(id: string, verifier: string): void;
  verifyReject(id: string): void;
  deleteHazard(id: string): void;
  clearAll(): void;
  get(id: string): HazardRecord | undefined;
}

export const useHazardStore = create<HazardStoreState & HazardStoreActions>()(
  persist(
    (set, get) => ({
      hazards: [],

      /** 登记隐患（发现 → 待整改） */
      addHazard(input) {
        const now = Date.now();
        const record: HazardRecord = {
          id: nanoid(),
          no: nextHazardNo(get().hazards, now),
          status: "待整改",
          createdAt: now,
          ...input,
        };
        set({ hazards: [record, ...get().hazards] });
        return record;
      },

      /** 认领整改：定整改人、整改措施、整改期限（待整改 → 整改中） */
      startRectify(id, input) {
        const now = Date.now();
        set({
          hazards: get().hazards.map((h) =>
            h.id === id && h.status === "待整改"
              ? {
                  ...h,
                  status: "整改中" as HazardStatus,
                  rectifier: input.rectifier,
                  rectification: input.rectification,
                  deadline: now + input.days * 86400000,
                }
              : h,
          ),
        });
      },

      /** 改完了，报验收（整改中 → 待验收） */
      reportVerify(id) {
        set({
          hazards: get().hazards.map((h) =>
            h.id === id && h.status === "整改中"
              ? { ...h, status: "待验收" as HazardStatus }
              : h,
          ),
        });
      },

      /** 验收合格，销号（待验收 → 已销号） */
      verifyPass(id, verifier) {
        const now = Date.now();
        set({
          hazards: get().hazards.map((h) =>
            h.id === id && h.status === "待验收"
              ? {
                  ...h,
                  status: "已销号" as HazardStatus,
                  verifier,
                  verifiedAt: now,
                }
              : h,
          ),
        });
      },

      /** 验收不合格，退回整改（待验收 → 整改中，重新定限期） */
      verifyReject(id) {
        set({
          hazards: get().hazards.map((h) =>
            h.id === id && h.status === "待验收"
              ? { ...h, status: "整改中" as HazardStatus }
              : h,
          ),
        });
      },

      deleteHazard(id) {
        set({ hazards: get().hazards.filter((h) => h.id !== id) });
      },

      clearAll() {
        set({ hazards: [] });
      },

      get(id) {
        return get().hazards.find((h) => h.id === id);
      },
    }),
    {
      name: StoreKey.Hazard,
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
