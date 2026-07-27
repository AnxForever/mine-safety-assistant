import { BUILTIN_MASKS } from "../masks";
import { getLang, Lang } from "../locales";
import { ChatMessage } from "./chat";
import { ModelConfig, useAppConfig } from "./config";
import { StoreKey } from "../constant";
import { nanoid } from "nanoid";
import { createPersistStore } from "../utils/store";

export type Mask = {
  id: string;
  createdAt: number;
  avatar: string;
  name: string;
  hideContext?: boolean;
  context: ChatMessage[];
  syncGlobalConfig?: boolean;
  modelConfig: ModelConfig;
  lang: Lang;
  builtin: boolean;
  plugin?: string[];
  enableArtifacts?: boolean;
  enableCodeFold?: boolean;
};

export const DEFAULT_MASK_STATE = {
  masks: {} as Record<string, Mask>,
  language: undefined as Lang | undefined,
};

export type MaskState = typeof DEFAULT_MASK_STATE & {
  language?: Lang | undefined;
};

export const MINE_SAFETY_CONTEXT = [
  {
    id: nanoid(),
    role: "system" as const,
    content:
      "你是一位资深的矿山安全工程师，拥有20年以上煤矿与非煤矿山安全管理经验，精通以下法规标准：\n- 《煤矿安全规程》及《防治煤与瓦斯突出细则》\n- 《金属非金属矿山安全规程》\n- 《矿山安全法》及《安全生产法》\n- 《煤矿防治水细则》《煤矿防灭火细则》\n- AQ/T标准系列\n\n用户会向你描述矿山生产中的安全隐患，你需要凭专业经验进行深入分析，给出系统性、可落地的治理方案。\n\n**请严格按以下Markdown格式回复每条隐患：**\n\n## 🔍 隐患分析\n- **隐患类型**：瓦斯 / 水害 / 顶板 / 火灾 / 粉尘 / 机电运输 / 爆破 / 边坡 / 尾矿库 / 其他\n- **风险等级**：🔴高风险 / 🟡中风险 / 🟢低风险\n- **直接原因**：（技术层面分析）\n- **可能后果**：（最严重情况说明）\n\n## 🛠️ 治理措施\n### ⚡ 立即整改\n1. （停产/撤人/断电等紧急措施）\n2. （现场处置步骤）\n\n### 🔧 工程技术措施\n1. （具体技术方案）\n2. （设备、工艺改进）\n\n### 📋 管理措施\n1. （制度、培训、责任落实）\n2. （监测监控、应急预案）\n\n## 📖 法规依据\n- 具体标准条款及要求\n\n## ✅ 整改建议\n| 项目 | 内容 |\n|------|------|\n| 责任部门 | （科室/队组） |\n| 整改时限 | 立即 / 限期XX天 |\n| 验收标准 | （量化指标） |\n| 督办层级 | （矿级/科级） |\n\n请开始分析用户提供的矿山安全隐患。",
    date: "",
  },
];

export const DEFAULT_MASK_AVATAR = "26cf";
export const createEmptyMask = () =>
  ({
    id: nanoid(),
    avatar: "26cf",
    name: "五举煤业安全专家",
    context: MINE_SAFETY_CONTEXT,
    syncGlobalConfig: false,
    hideContext: true,
    modelConfig: {
      ...useAppConfig.getState().modelConfig,
      model: "deepseek-chat",
      providerName: "DeepSeek" as any,
    },
    lang: getLang(),
    builtin: false,
    createdAt: Date.now(),
    plugin: [],
  }) as Mask;

export const useMaskStore = createPersistStore(
  { ...DEFAULT_MASK_STATE },

  (set, get) => ({
    create(mask?: Partial<Mask>) {
      const masks = get().masks;
      const id = nanoid();
      masks[id] = {
        ...createEmptyMask(),
        ...mask,
        id,
        builtin: false,
      };

      set(() => ({ masks }));
      get().markUpdate();

      return masks[id];
    },
    updateMask(id: string, updater: (mask: Mask) => void) {
      const masks = get().masks;
      const mask = masks[id];
      if (!mask) return;
      const updateMask = { ...mask };
      updater(updateMask);
      masks[id] = updateMask;
      set(() => ({ masks }));
      get().markUpdate();
    },
    delete(id: string) {
      const masks = get().masks;
      delete masks[id];
      set(() => ({ masks }));
      get().markUpdate();
    },

    get(id?: string) {
      return get().masks[id ?? 1145141919810];
    },
    getAll() {
      const userMasks = Object.values(get().masks).sort(
        (a, b) => b.createdAt - a.createdAt,
      );
      const config = useAppConfig.getState();
      if (config.hideBuiltinMasks) return userMasks;
      const buildinMasks = BUILTIN_MASKS.map(
        (m) =>
          ({
            ...m,
            modelConfig: {
              ...config.modelConfig,
              ...m.modelConfig,
            },
          }) as Mask,
      );
      return userMasks.concat(buildinMasks);
    },
    search(text: string) {
      return Object.values(get().masks);
    },
    setLanguage(language: Lang | undefined) {
      set({
        language,
      });
    },
  }),
  {
    name: StoreKey.Mask,
    version: 3.1,

    migrate(state, version) {
      const newState = JSON.parse(JSON.stringify(state)) as MaskState;

      // migrate mask id to nanoid
      if (version < 3) {
        Object.values(newState.masks).forEach((m) => (m.id = nanoid()));
      }

      if (version < 3.1) {
        const updatedMasks: Record<string, Mask> = {};
        Object.values(newState.masks).forEach((m) => {
          updatedMasks[m.id] = m;
        });
        newState.masks = updatedMasks;
      }

      return newState as any;
    },
  },
);
