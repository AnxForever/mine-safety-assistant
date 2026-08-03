// nanoid 5 为纯 ESM，jest 不转换 node_modules，这里 mock 掉
let mockId = 0;
jest.mock("nanoid", () => ({
  nanoid: () => `meeting-id-${++mockId}`,
}));

import {
  buildMeetingContent,
  getTodayMeeting,
  hasMeetingToday,
  nextMeetingNo,
  PreShiftMeeting,
  searchOperationsForMeeting,
  useMeetingStore,
} from "../app/store/meeting";
import { getAllStandardOperations } from "../app/knowledge";

function makeMeeting(partial: Partial<PreShiftMeeting>): PreShiftMeeting {
  return {
    id: "m1",
    no: "MJ-20260803-早班-001",
    date: "2026-08-03",
    shift: "早班",
    team: "机电二队",
    task: "检修主通风机",
    risks: [],
    reminders: [],
    notes: "",
    attended: "",
    host: "老李",
    createdAt: 0,
    ...partial,
  };
}

describe("nextMeetingNo", () => {
  test("increments within same date and shift", () => {
    const existing = [
      makeMeeting({ no: "MJ-20260803-早班-001" }),
      makeMeeting({ no: "MJ-20260803-早班-002" }),
    ];
    expect(nextMeetingNo(existing, "2026-08-03", "早班")).toBe("MJ-20260803-早班-003");
  });

  test("different shift resets the counter", () => {
    const existing = [makeMeeting({ no: "MJ-20260803-早班-002" })];
    expect(nextMeetingNo(existing, "2026-08-03", "夜班")).toBe("MJ-20260803-夜班-001");
  });

  test("different date resets the counter", () => {
    const existing = [makeMeeting({ no: "MJ-20260803-早班-002" })];
    expect(nextMeetingNo(existing, "2026-08-04", "早班")).toBe("MJ-20260804-早班-001");
  });
});

describe("hasMeetingToday / getTodayMeeting", () => {
  const meetings = [
    makeMeeting({ date: "2026-08-02", shift: "早班", createdAt: 100 }),
    makeMeeting({ date: "2026-08-03", shift: "早班", createdAt: 200 }),
    makeMeeting({ date: "2026-08-03", shift: "中班", createdAt: 300 }),
  ];

  test("detects a meeting for date+shift", () => {
    expect(hasMeetingToday(meetings, "2026-08-03", "早班")).toBe(true);
    expect(hasMeetingToday(meetings, "2026-08-03", "夜班")).toBe(false);
  });

  test("returns the latest meeting of the day", () => {
    const today = getTodayMeeting(meetings, "2026-08-03");
    expect(today?.shift).toBe("中班");
  });

  test("returns undefined when no meeting that day", () => {
    expect(getTodayMeeting(meetings, "2026-08-04")).toBeUndefined();
  });
});

describe("buildMeetingContent", () => {
  test("pulls risks and reminders from a real standard operation", () => {
    const op = getAllStandardOperations()[0];
    const content = buildMeetingContent(op.id);
    expect(content.risks.length).toBe(op.risks.length);
    expect(content.reminders.length).toBe(op.plainReminders.length);
    // 风险文本带等级和后果
    expect(content.risks[0]).toMatch(/风险/);
    expect(content.risks[0]).toContain("：");
  });

  test("returns empty for unknown operation", () => {
    expect(buildMeetingContent("not-exist")).toEqual({ risks: [], reminders: [] });
  });
});

describe("searchOperationsForMeeting", () => {
  test("finds operations by keyword", () => {
    const results = searchOperationsForMeeting("放炮");
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].id).toBe("blasting");
  });

  test("returns at most 6 results", () => {
    const results = searchOperationsForMeeting("作业");
    expect(results.length).toBeLessThanOrEqual(6);
  });
});

describe("meeting store", () => {
  beforeEach(() => {
    useMeetingStore.getState().clearAll();
  });

  test("addMeeting stores the record with a generated number", () => {
    const store = useMeetingStore.getState();
    const m = store.addMeeting({
      date: "2026-08-03",
      shift: "早班",
      team: "机电二队",
      task: "检修主通风机",
      operationId: "hoist-repair",
      risks: ["瓦斯（高风险）：停机导致通风失效"],
      reminders: ["先问调度，备用风机转起来没有"],
      notes: "带好吊装工具",
      attended: "出勤8人",
      host: "老李",
    });
    expect(m.no).toMatch(/^MJ-20260803-早班-\d{3}$/);
    expect(useMeetingStore.getState().meetings.length).toBe(1);
    expect(useMeetingStore.getState().get(m.id)?.task).toBe("检修主通风机");
  });

  test("meetings are sorted newest first", () => {
    const store = useMeetingStore.getState();
    store.addMeeting({
      date: "2026-08-03",
      shift: "早班",
      team: "甲队",
      task: "任务1",
      risks: [],
      reminders: [],
      notes: "",
      attended: "",
      host: "a",
    });
    store.addMeeting({
      date: "2026-08-03",
      shift: "中班",
      team: "乙队",
      task: "任务2",
      risks: [],
      reminders: [],
      notes: "",
      attended: "",
      host: "b",
    });
    const meetings = useMeetingStore.getState().meetings;
    expect(meetings[0].task).toBe("任务2");
    expect(meetings[1].task).toBe("任务1");
  });

  test("deleteMeeting removes the record", () => {
    const store = useMeetingStore.getState();
    const m = store.addMeeting({
      date: "2026-08-03",
      shift: "早班",
      team: "甲队",
      task: "任务1",
      risks: [],
      reminders: [],
      notes: "",
      attended: "",
      host: "a",
    });
    store.deleteMeeting(m.id);
    expect(useMeetingStore.getState().meetings.length).toBe(0);
  });
});
