// 法规标准库 - 常用关键条款摘录（供 AI 助手、培训考试、隐患判定引用）
// 条款内容为精简摘录，使用时以正式文件为准

import { RegulationItem } from "./types";

export const REGULATIONS: RegulationItem[] = [
  {
    id: "reg-135",
    name: "《煤矿安全规程》",
    clause: "第135条",
    content: "矿井必须有完整独立可靠的通风系统。",
    categories: ["瓦斯"],
  },
  {
    id: "reg-170",
    name: "《煤矿安全规程》",
    clause: "第170条",
    content:
      "采掘工作面回风流中瓦斯浓度达到1.0%时，必须停止工作、撤出人员、切断电源，采取措施处理。",
    categories: ["瓦斯"],
  },
  {
    id: "reg-171",
    name: "《煤矿安全规程》",
    clause: "第171条",
    content:
      "采掘工作面风流中瓦斯浓度达到1.5%时，必须停止工作、切断电源、撤出人员，进行处理。",
    categories: ["瓦斯"],
  },
  {
    id: "reg-172",
    name: "《煤矿安全规程》",
    clause: "第172条",
    content: "放炮地点附近20m以内风流中瓦斯浓度达到1.0%时，严禁装药放炮。",
    categories: ["瓦斯", "爆破"],
  },
  {
    id: "reg-vent-backup",
    name: "《煤矿安全规程》",
    clause: "通风系统相关规定",
    content:
      "矿井必须采用机械通风，主要通风机必须保持连续运转，备用通风机必须能在规定时间内启动。",
    categories: ["瓦斯", "机电"],
  },
  {
    id: "reg-electric-no-live",
    name: "《煤矿安全规程》",
    clause: "电气检修相关规定",
    content:
      "检修电气设备必须停电、验电、放电、挂牌，严禁带电检修、带电搬迁电气设备。",
    categories: ["机电"],
  },
  {
    id: "reg-water-probe",
    name: "《煤矿防治水细则》",
    clause: "第8条",
    content: "必须坚持“预测预报、有疑必探、先探后掘、先治后采”的防治水原则。",
    categories: ["水害"],
  },
  {
    id: "reg-roof-no-gap",
    name: "《煤矿安全规程》",
    clause: "掘进相关规定",
    content:
      "掘进工作面严禁空顶作业，支护必须紧跟迎头，空顶距不得超过作业规程规定。",
    categories: ["顶板"],
  },
  {
    id: "reg-belt-stop",
    name: "《煤矿安全规程》",
    clause: "运输相关规定",
    content:
      "胶带输送机运行中严禁清理积煤、处理故障；检修时必须停机、闭锁、挂牌。",
    categories: ["运输", "机电"],
  },
  {
    id: "reg-blast-guard",
    name: "《煤矿安全规程》",
    clause: "放炮警戒相关规定",
    content:
      "放炮前必须设置警戒，撤出警戒线以内全部人员，警戒距离按规程规定执行。",
    categories: ["爆破"],
  },
  {
    id: "reg-hot-work",
    name: "《煤矿安全规程》",
    clause: "井下电气焊相关规定",
    content:
      "井下进行电焊、气焊和喷灯焊接等动火作业，必须制定安全措施并履行审批手续，作业地点前后20m范围内瓦斯浓度超限时严禁动火。",
    categories: ["火灾", "瓦斯"],
  },
  {
    id: "reg-aq1029",
    name: "AQ 1029-2019",
    clause: "《煤矿安全监控系统及检测仪器使用管理规范》",
    content:
      "煤矿安全监控系统必须实现瓦斯超限报警、断电闭锁功能，传感器按规定位置、数量安装并定期调校。",
    categories: ["瓦斯", "机电"],
  },
  {
    id: "reg-safety-law",
    name: "《安全生产法》",
    clause: "第44条",
    content:
      "生产经营单位必须对从业人员进行安全生产教育和培训，保证从业人员具备必要的安全生产知识，熟悉有关的安全生产规章制度和安全操作规程。",
    categories: ["其他"],
  },
  {
    id: "reg-mine-safety-law",
    name: "《矿山安全法》",
    clause: "第25条",
    content:
      "矿山企业必须对职工进行安全教育、培训；未经安全教育、培训的，不得上岗作业。特种作业人员必须持证上岗。",
    categories: ["其他"],
  },
];
