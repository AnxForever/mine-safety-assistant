// 核心知识库 - 统一数据访问接口
// 各业务模块（AI助手、风险辨识、隐患排查、数据分析等）一律通过本模块取数，
// 后续接入数据库 / RAG 时仅需替换本文件内部实现，接口保持不变

import {
  AccidentCase,
  RegulationItem,
  RiskCategory,
  RiskItem,
  StandardOperation,
} from "./types";
import { STANDARD_OPERATIONS } from "./standard-ops";
import { ACCIDENT_CASES } from "./accident-cases";
import { REGULATIONS } from "./regulations";

export * from "./types";
export { STANDARD_OPERATIONS } from "./standard-ops";
export { ACCIDENT_CASES } from "./accident-cases";
export { REGULATIONS } from "./regulations";

/** 按 id 取标准作业 */
export function getStandardOperation(
  id: string,
): StandardOperation | undefined {
  return STANDARD_OPERATIONS.find((op) => op.id === id);
}

/** 全部标准作业 */
export function getAllStandardOperations(): StandardOperation[] {
  return STANDARD_OPERATIONS;
}

/**
 * 按关键词搜索（匹配标题/别名/岗位/风险/措施/提醒全文）
 * 长关键词按 2 字窗口拆分，任一窗口命中即匹配——
 * 解决口语化语序问题（如"检修主通风机"应命中"主通风机检修作业"）
 */
export function searchStandardOperations(keyword: string): StandardOperation[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return [];
  const windows =
    kw.length <= 2
      ? [kw]
      : Array.from({ length: kw.length - 1 }, (_, i) => kw.slice(i, i + 2));
  return STANDARD_OPERATIONS.filter((op) => {
    const haystack = [
      op.title,
      op.position,
      ...op.alias,
      ...op.risks.flatMap((r) => [r.name, r.consequence]),
      ...op.phases.flatMap((p) => p.steps),
      ...op.plainReminders,
    ]
      .join(" ")
      .toLowerCase();
    return windows.some((w) => haystack.includes(w));
  });
}

/** 按风险类型筛选作业 */
export function getOperationsByCategory(
  category: RiskCategory,
): StandardOperation[] {
  return STANDARD_OPERATIONS.filter((op) => op.categories.includes(category));
}

/** 风险库视图：聚合全部风险条目（按风险名去重） */
export function getAllRisks(): RiskItem[] {
  const seen = new Set<string>();
  const risks: RiskItem[] = [];
  for (const op of STANDARD_OPERATIONS) {
    for (const risk of op.risks) {
      if (!seen.has(risk.name)) {
        seen.add(risk.name);
        risks.push(risk);
      }
    }
  }
  return risks;
}

/** 各风险类型的作业数量统计（数据分析用） */
export function countOperationsByCategory(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const op of STANDARD_OPERATIONS) {
    for (const cat of op.categories) {
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
  }
  return counts;
}

// ================= 事故案例库 =================

/** 全部事故案例 */
export function getAllAccidentCases(): AccidentCase[] {
  return ACCIDENT_CASES;
}

/** 按 id 取事故案例 */
export function getAccidentCase(id: string): AccidentCase | undefined {
  return ACCIDENT_CASES.find((c) => c.id === id);
}

/** 按关键词搜索事故案例（标题/场景/经过/原因/教训） */
export function searchAccidentCases(keyword: string): AccidentCase[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return [];
  return ACCIDENT_CASES.filter((c) => {
    const haystack = [
      c.title,
      c.scene,
      c.process,
      ...c.causes,
      ...c.lessons,
      ...c.regulations,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(kw);
  });
}

/** 按事故类型筛选案例 */
export function getCasesByCategory(category: RiskCategory): AccidentCase[] {
  return ACCIDENT_CASES.filter((c) => c.category === category);
}

// ================= 法规标准库 =================

/** 全部法规条款 */
export function getAllRegulations(): RegulationItem[] {
  return REGULATIONS;
}

/** 按关键词搜索法规条款 */
export function searchRegulations(keyword: string): RegulationItem[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return [];
  return REGULATIONS.filter((r) => {
    const haystack = [r.name, r.clause, r.content].join(" ").toLowerCase();
    return haystack.includes(kw);
  });
}

/** 按关联风险类型筛选法规条款 */
export function getRegulationsByCategory(
  category: RiskCategory,
): RegulationItem[] {
  return REGULATIONS.filter((r) => r.categories.includes(category));
}
