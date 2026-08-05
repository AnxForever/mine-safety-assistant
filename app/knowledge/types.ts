// 五举煤业智慧安全管理平台 - 核心知识库数据模型
// 一套标准作业数据内嵌风险、措施、提醒、法规，支撑多个库视图：
// 标准作业库（StandardOperation）、风险库（聚合 risks）、治理措施库（phases）

export type RiskCategory =
  | "瓦斯"
  | "水害"
  | "顶板"
  | "火灾"
  | "粉尘"
  | "机电"
  | "运输"
  | "爆破"
  | "高处坠落"
  | "其他";

export type RiskLevel = "高" | "中" | "低";

/** 风险条目（风险库的最小单元） */
export interface RiskItem {
  name: string;
  category: RiskCategory;
  level: RiskLevel;
  /** 可能后果（最严重情况） */
  consequence: string;
}

export type OperationPhase = "作业前" | "作业中" | "作业后";

export interface PhaseSteps {
  phase: OperationPhase;
  steps: string[];
}

/** 作业审批要求（作业票制度，按建设方案 3.3 审批流程设计） */
export interface ApprovalRequirement {
  /** 作业票名称，如 "动火作业票" */
  ticket: string;
  /** 审批部门 */
  department: string;
  /** 提前办理时限，如 "24小时前" */
  leadTime: string;
  /** 票面有效期，如 "当班有效" */
  validity: string;
}

/** 标准作业条目 */
export interface StandardOperation {
  id: string;
  /** 作业名称 */
  title: string;
  /** 搜索别名，如 "放炮"、"爆破" */
  alias: string[];
  /** 适用岗位 */
  position: string;
  /** 涉及的风险类型 */
  categories: RiskCategory[];
  /** 关键风险及可能后果 */
  risks: RiskItem[];
  /** 分阶段安全措施（治理措施库视图） */
  phases: PhaseSteps[];
  /** 大白话提醒（工人听得懂的保命要点） */
  plainReminders: string[];
  /** 法规依据 */
  regulations: string[];
  /** 作业审批要求（需办理作业票的作业必填，其余省略） */
  approval?: ApprovalRequirement;
}

/** 事故案例条目（事故案例库，用于警示教育与培训） */
export interface AccidentCase {
  id: string;
  /** 案例标题 */
  title: string;
  /** 事故类型 */
  category: RiskCategory;
  /** 事故场景（典型化描述，不涉及具体矿名） */
  scene: string;
  /** 事故经过 */
  process: string;
  /** 事故原因 */
  causes: string[];
  /** 教训与防范要点 */
  lessons: string[];
  /** 关联的标准作业 id */
  relatedOperationId?: string;
  /** 违反的法规依据 */
  regulations: string[];
}

/** 法规标准条目（法规标准库） */
export interface RegulationItem {
  id: string;
  /** 法规名称 */
  name: string;
  /** 条款编号，如 "第135条" */
  clause: string;
  /** 条款内容摘要 */
  content: string;
  /** 关联的风险类型 */
  categories: RiskCategory[];
}
