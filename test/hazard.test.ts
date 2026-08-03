// nanoid 5 为纯 ESM，jest 不转换 node_modules，这里 mock 掉
let mockId = 0;
jest.mock("nanoid", () => ({
  nanoid: () => `test-id-${++mockId}`,
}));

import {
  HazardRecord,
  isOverdue,
  nextHazardNo,
  overdueDays,
  useHazardStore,
} from "../app/store/hazard";

const DAY = 86400000;

function makeRecord(partial: Partial<HazardRecord>): HazardRecord {
  return {
    id: "t1",
    no: "HZ-20260803-001",
    description: "测试隐患",
    location: "测试地点",
    category: "机电",
    level: "一般",
    finder: "测试员",
    createdAt: Date.now(),
    status: "待整改",
    ...partial,
  };
}

describe("nextHazardNo", () => {
  test("increments within the same day", () => {
    const now = new Date(2026, 7, 3, 10, 0).getTime();
    const existing: HazardRecord[] = [
      makeRecord({ no: "HZ-20260803-001" }),
      makeRecord({ no: "HZ-20260803-002" }),
    ];
    expect(nextHazardNo(existing, now)).toBe("HZ-20260803-003");
  });

  test("starts from 001 on a new day", () => {
    const now = new Date(2026, 7, 4, 8, 0).getTime();
    const existing: HazardRecord[] = [makeRecord({ no: "HZ-20260803-005" })];
    expect(nextHazardNo(existing, now)).toBe("HZ-20260804-001");
  });

  test("formats month and day with leading zeros", () => {
    const now = new Date(2026, 0, 5, 9, 0).getTime();
    expect(nextHazardNo([], now)).toBe("HZ-20260105-001");
  });
});

describe("isOverdue / overdueDays", () => {
  const now = 1000 * DAY;

  test("not overdue when no deadline is set", () => {
    expect(isOverdue(makeRecord({ status: "整改中" }), now)).toBe(false);
  });

  test("not overdue before the deadline", () => {
    expect(
      isOverdue(makeRecord({ status: "整改中", deadline: now + DAY }), now),
    ).toBe(false);
  });

  test("overdue after the deadline", () => {
    expect(
      isOverdue(makeRecord({ status: "整改中", deadline: now - DAY }), now),
    ).toBe(true);
    expect(overdueDays(makeRecord({ status: "整改中", deadline: now - 3 * DAY }), now)).toBe(3);
  });

  test("closed records are never overdue", () => {
    expect(
      isOverdue(
        makeRecord({ status: "已销号", deadline: now - DAY, verifiedAt: now }),
        now,
      ),
    ).toBe(false);
  });
});

describe("hazard store status flow", () => {
  beforeEach(() => {
    useHazardStore.getState().clearAll();
  });

  test("full lifecycle: 待整改 → 整改中 → 待验收 → 已销号", () => {
    const store = useHazardStore.getState();
    const record = store.addHazard({
      description: "皮带托辊坏了3个",
      location: "南二采区回风巷",
      category: "机电",
      level: "一般",
      finder: "老张",
    });

    expect(record.status).toBe("待整改");
    expect(record.no).toMatch(/^HZ-\d{8}-001$/);
    expect(useHazardStore.getState().hazards[0].status).toBe("待整改");

    store.startRectify(record.id, {
      rectifier: "老李",
      rectification: "换3个新托辊",
      days: 3,
    });
    const rectifying = useHazardStore.getState().hazards[0];
    expect(rectifying.status).toBe("整改中");
    expect(rectifying.rectifier).toBe("老李");
    expect(rectifying.deadline).toBeDefined();

    useHazardStore.getState().reportVerify(record.id);
    expect(useHazardStore.getState().hazards[0].status).toBe("待验收");

    useHazardStore.getState().verifyPass(record.id, "安监小王");
    const closed = useHazardStore.getState().hazards[0];
    expect(closed.status).toBe("已销号");
    expect(closed.verifier).toBe("安监小王");
    expect(closed.verifiedAt).toBeDefined();
  });

  test("rejected verification returns to 整改中", () => {
    const store = useHazardStore.getState();
    const record = store.addHazard({
      description: "顶板裂缝",
      location: "机掘巷",
      category: "顶板",
      level: "重大",
      finder: "老赵",
    });
    store.startRectify(record.id, { rectifier: "老李", rectification: "补锚杆", days: 7 });
    store.reportVerify(record.id);
    store.verifyReject(record.id);

    expect(useHazardStore.getState().hazards[0].status).toBe("整改中");
  });

  test("actions on wrong status are no-ops", () => {
    const store = useHazardStore.getState();
    const record = store.addHazard({
      description: "瓦斯探头糊了",
      location: "采面",
      category: "瓦斯",
      level: "重大",
      finder: "老张",
    });
    // 待整改状态直接验收不生效
    store.verifyPass(record.id, "安监小王");
    expect(useHazardStore.getState().hazards[0].status).toBe("待整改");
  });

  test("numbered records keep increasing across the day", () => {
    const store = useHazardStore.getState();
    const a = store.addHazard({ description: "1", location: "x", category: "机电", level: "一般", finder: "f" });
    const b = store.addHazard({ description: "2", location: "x", category: "机电", level: "一般", finder: "f" });
    expect(a.no.endsWith("001")).toBe(true);
    expect(b.no.endsWith("002")).toBe(true);
  });
});
