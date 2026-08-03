import {
  STANDARD_OPERATIONS,
  countOperationsByCategory,
  getAllAccidentCases,
  getAllRegulations,
  getAllRisks,
  getAllStandardOperations,
  getCasesByCategory,
  getOperationsByCategory,
  getRegulationsByCategory,
  getStandardOperation,
  searchAccidentCases,
  searchRegulations,
  searchStandardOperations,
} from "../app/knowledge";

describe("standard operations", () => {
  test("has at least one operation per major risk category", () => {
    const categories = countOperationsByCategory();
    // 八类风险（瓦斯/水害/顶板/火灾/粉尘/机电/运输/爆破）都应至少有一条作业覆盖
    for (const cat of ["瓦斯", "水害", "顶板", "火灾", "粉尘", "机电", "运输", "爆破"]) {
      expect(categories[cat] ?? 0).toBeGreaterThan(0);
    }
  });

  test("operation ids are unique", () => {
    const ids = getAllStandardOperations().map((op) => op.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("every operation has non-empty risks, phases, reminders and regulations", () => {
    for (const op of getAllStandardOperations()) {
      expect(op.risks.length).toBeGreaterThan(0);
      expect(op.risks.some((r) => r.name && r.consequence)).toBe(true);
      expect(op.phases.length).toBeGreaterThan(0);
      expect(op.plainReminders.length).toBeGreaterThan(0);
      expect(op.regulations.length).toBeGreaterThan(0);
    }
  });

  test("each operation has all three phases in order", () => {
    for (const op of getAllStandardOperations()) {
      expect(op.phases.map((p) => p.phase)).toEqual(["作业前", "作业中", "作业后"]);
    }
  });
});

describe("getStandardOperation", () => {
  test("returns the operation by id", () => {
    const op = getStandardOperation("blasting");
    expect(op?.title).toContain("放炮");
  });

  test("returns undefined for unknown id", () => {
    expect(getStandardOperation("not-exist")).toBeUndefined();
  });
});

describe("searchStandardOperations", () => {
  test("matches by title", () => {
    expect(searchStandardOperations("放炮").map((op) => op.id)).toContain("blasting");
  });

  test("matches by alias", () => {
    expect(searchStandardOperations("皮带").map((op) => op.id)).toContain("conveyor-repair");
  });

  test("matches by risk name", () => {
    expect(searchStandardOperations("瓦斯爆炸").map((op) => op.id)).toContain("blasting");
  });

  test("returns empty array for blank keyword", () => {
    expect(searchStandardOperations("  ")).toEqual([]);
  });

  test("matches with free word order (检修主通风机 → 主通风机检修作业)", () => {
    expect(searchStandardOperations("检修主通风机").map((op) => op.id)).toContain(
      "hoist-repair",
    );
  });
});

describe("getOperationsByCategory", () => {
  test("filters operations by risk category", () => {
    const waterOps = getOperationsByCategory("水害");
    expect(waterOps.length).toBeGreaterThan(0);
    expect(waterOps.every((op) => op.categories.includes("水害"))).toBe(true);
  });
});

describe("getAllRisks", () => {
  test("deduplicates risks by name", () => {
    const risks = getAllRisks();
    expect(risks.length).toBe(new Set(risks.map((r) => r.name)).size);
  });

  test("risks carry category and level", () => {
    for (const risk of getAllRisks()) {
      expect(risk.category).toBeTruthy();
      expect(["高", "中", "低"]).toContain(risk.level);
    }
  });
});

describe("countOperationsByCategory", () => {
  test("counts categories across all operations", () => {
    const counts = countOperationsByCategory();
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(getAllStandardOperations().length);
  });
});

test("STANDARD_OPERATIONS is non-empty", () => {
  expect(STANDARD_OPERATIONS.length).toBeGreaterThan(0);
});

describe("accident cases", () => {
  test("every case has causes, lessons and regulations", () => {
    for (const c of getAllAccidentCases()) {
      expect(c.causes.length).toBeGreaterThan(0);
      expect(c.lessons.length).toBeGreaterThan(0);
      expect(c.regulations.length).toBeGreaterThan(0);
    }
  });

  test("relatedOperationId always points to an existing standard operation", () => {
    const opIds = new Set(getAllStandardOperations().map((op) => op.id));
    for (const c of getAllAccidentCases()) {
      if (c.relatedOperationId) {
        expect(opIds.has(c.relatedOperationId)).toBe(true);
      }
    }
  });

  test("covers all major accident categories", () => {
    const categories = new Set(getAllAccidentCases().map((c) => c.category));
    for (const cat of ["瓦斯", "水害", "顶板", "火灾", "机电", "爆破"]) {
      expect(categories.has(cat as never)).toBe(true);
    }
  });

  test("search matches by title and keyword", () => {
    expect(searchAccidentCases("瓦斯爆炸")[0]?.id).toBe("case-gas-explosion");
    expect(searchAccidentCases("警戒")[0]?.id).toBe("case-blast-unguarded");
  });

  test("filters by category", () => {
    expect(getCasesByCategory("机电").length).toBeGreaterThan(0);
    expect(getCasesByCategory("机电").every((c) => c.category === "机电")).toBe(true);
  });
});

describe("regulations", () => {
  test("regulations are non-empty with clause and content", () => {
    const regs = getAllRegulations();
    expect(regs.length).toBeGreaterThan(0);
    for (const r of regs) {
      expect(r.clause).toBeTruthy();
      expect(r.content).toBeTruthy();
      expect(r.categories.length).toBeGreaterThan(0);
    }
  });

  test("search matches by content keyword", () => {
    expect(searchRegulations("瓦斯浓度").some((r) => r.clause === "第170条")).toBe(true);
  });

  test("filters by category", () => {
    const waterRegs = getRegulationsByCategory("水害");
    expect(waterRegs.length).toBeGreaterThan(0);
    expect(waterRegs.every((r) => r.categories.includes("水害"))).toBe(true);
  });
});
