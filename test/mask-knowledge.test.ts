import { CN_MASKS } from "../app/masks/cn";
import { getAllStandardOperations } from "../app/knowledge";

describe("safety mask knowledge integration", () => {
  const mask = CN_MASKS.find((m) => m.name === "五举煤业安全专家");
  const sys = mask?.context.find((c) => c.role === "system")?.content ?? "";

  test("safety mask exists", () => {
    expect(mask).toBeDefined();
  });

  test("system prompt embeds every standard operation from the knowledge base", () => {
    for (const op of getAllStandardOperations()) {
      expect(sys).toContain(op.title);
    }
  });

  test("system prompt includes the priority-reference instruction", () => {
    expect(sys).toContain("标准作业库");
    expect(sys).toContain("优先引用");
  });

  test("user example matches the hoist-repair operation in the knowledge base", () => {
    const user = mask?.context.find((c) => c.role === "user")?.content ?? "";
    expect(user).toContain("更换主通风机叶片");
    expect(getAllStandardOperations().some((op) => op.alias.includes("更换叶片"))).toBe(true);
  });
});
