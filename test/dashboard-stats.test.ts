// nanoid 5 为纯 ESM，jest 不转换 node_modules，这里 mock 掉
jest.mock("nanoid", () => ({
  nanoid: () => "mock-id",
}));

import {
  examStats,
  hazardStats,
  knowledgeStats,
  meetingStats,
  topCategories,
} from "../app/components/dashboard-stats";
import { HazardRecord } from "../app/store/hazard";
import { ExamRecord } from "../app/store/exam";
import { PreShiftMeeting } from "../app/store/meeting";
import { getAllAccidentCases, getAllRegulations, getAllRisks, getAllStandardOperations } from "../app/knowledge";

const DAY = 86400000;

function makeHazard(partial: Partial<HazardRecord>): HazardRecord {
  return {
    id: "h1",
    no: "HZ-001",
    description: "测试",
    location: "x",
    category: "机电",
    level: "一般",
    finder: "f",
    createdAt: 0,
    status: "待整改",
    ...partial,
  };
}

function makeExam(partial: Partial<ExamRecord>): ExamRecord {
  return { date: 0, score: 10, total: 20, passed: true, ...partial };
}

function makeMeeting(partial: Partial<PreShiftMeeting>): PreShiftMeeting {
  return {
    id: "m1",
    no: "MJ-001",
    date: "2026-08-03",
    shift: "早班",
    team: "甲队",
    task: "t",
    risks: ["r1"],
    reminders: ["a1"],
    notes: "",
    attended: "",
    host: "h",
    createdAt: 0,
    ...partial,
  };
}

describe("hazardStats", () => {
  const now = 1000 * DAY;
  const hazards = [
    makeHazard({ status: "已销号", verifiedAt: now }),
    makeHazard({ status: "已销号", verifiedAt: now }),
    makeHazard({ status: "整改中", deadline: now - DAY }), // 超期
    makeHazard({ status: "待验收" }),
    makeHazard({ status: "待整改", level: "重大", category: "瓦斯" }),
    makeHazard({ status: "待整改", category: "瓦斯" }),
  ];

  test("counts statuses and totals", () => {
    const s = hazardStats(hazards, now);
    expect(s.total).toBe(6);
    expect(s.closed).toBe(2);
    expect(s.rectifying).toBe(1);
    expect(s.waiting).toBe(2);
    expect(s.verifying).toBe(1);
  });

  test("computes close rate", () => {
    expect(hazardStats(hazards, now).closeRate).toBeCloseTo(2 / 6);
    expect(hazardStats([], now).closeRate).toBe(0);
  });

  test("flags overdue and major hazards", () => {
    const s = hazardStats(hazards, now);
    expect(s.overdue).toBe(1);
    expect(s.major).toBe(1);
  });

  test("groups by level and category with counts", () => {
    const s = hazardStats(hazards, now);
    expect(s.byLevel).toEqual([
      { level: "重大", count: 1 },
      { level: "一般", count: 5 },
    ]);
    const gas = s.byCategory.find((c) => c.category === "瓦斯");
    expect(gas?.count).toBe(2);
  });
});

describe("knowledgeStats", () => {
  test("counts all libraries", () => {
    const s = knowledgeStats(
      getAllStandardOperations(),
      getAllRisks(),
      getAllAccidentCases(),
      getAllRegulations(),
    );
    expect(s.operations).toBe(getAllStandardOperations().length);
    expect(s.risks).toBe(getAllRisks().length);
    expect(s.cases).toBe(getAllAccidentCases().length);
    expect(s.regulations).toBe(getAllRegulations().length);
  });

  test("risk level distribution sums to total risks", () => {
    const s = knowledgeStats(
      getAllStandardOperations(),
      getAllRisks(),
      getAllAccidentCases(),
      getAllRegulations(),
    );
    const sum = s.riskLevels.reduce((a, b) => a + b.count, 0);
    expect(sum).toBe(s.risks);
  });
});

describe("examStats", () => {
  test("empty records produce zero stats", () => {
    const s = examStats([]);
    expect(s.attempts).toBe(0);
    expect(s.latest).toBeNull();
  });

  test("computes pass rate and averages", () => {
    const s = examStats([
      makeExam({ score: 16, total: 20 }), // 80% 及格
      makeExam({ score: 10, total: 20, passed: false }), // 50% 不及格
    ]);
    expect(s.attempts).toBe(2);
    expect(s.passedCount).toBe(1);
    expect(s.passRate).toBeCloseTo(0.5);
    expect(s.avgRatio).toBeCloseTo(0.65);
    expect(s.bestScore).toBeCloseTo(0.8);
  });

  test("latest is the first record", () => {
    const s = examStats([makeExam({ score: 18, total: 20 })]);
    expect(s.latest?.score).toBe(18);
  });
});

describe("meetingStats", () => {
  test("counts meetings and told risks", () => {
    const s = meetingStats([
      makeMeeting({ shift: "早班", risks: ["a", "b"], reminders: ["x"] }),
      makeMeeting({ shift: "夜班", risks: ["c"], reminders: [] }),
    ]);
    expect(s.total).toBe(2);
    expect(s.risksTold).toBe(3);
    expect(s.remindersTold).toBe(1);
    const early = s.byShift.find((x) => x.shift === "早班");
    expect(early?.count).toBe(1);
  });
});

describe("topCategories", () => {
  test("folds the tail into 其他", () => {
    const input = [
      { category: "a", count: 5 },
      { category: "b", count: 4 },
      { category: "c", count: 3 },
      { category: "d", count: 2 },
    ];
    const top = topCategories(input, 2);
    expect(top).toEqual([
      { category: "a", count: 5 },
      { category: "b", count: 4 },
      { category: "其他", count: 5 },
    ]);
  });

  test("returns as-is when under the cap", () => {
    const input = [{ category: "a", count: 1 }];
    expect(topCategories(input, 6)).toEqual(input);
  });
});
