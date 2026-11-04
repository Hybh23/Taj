import { describe, expect, it } from "vitest";
import { isValidUsername, loginEmail, usernameOf } from "./admin-username";

describe("اسم المستخدم ← الإيميل الداخلي", () => {
  it("الإنجليزي كما هو، بحروف صغيرة", () => {
    expect(loginEmail("Khaled")).toBe("khaled@users.tajaldahbia.ly");
    expect(loginEmail("  khaled.taj ")).toBe("khaled.taj@users.tajaldahbia.ly");
  });
  it("العربي يرجع نفسه بالضبط", () => {
    const e = loginEmail("خالد");
    expect(e).toMatch(/^u-[0-9a-f]+@users\.tajaldahbia\.ly$/);
    expect(usernameOf(e)).toBe("خالد");
    expect(e.split("@")[0].length).toBeLessThanOrEqual(64);
    expect(loginEmail("خالد بن علي").split("@")[0].length).toBeLessThanOrEqual(64);
  });
  it("الإيميل العادي يقعد إيميل (الحسابات القديمة)", () => {
    expect(loginEmail("Owner@Taj.ly")).toBe("owner@taj.ly");
    expect(usernameOf("owner@taj.ly")).toBeNull();
  });
  it("الشروط", () => {
    expect(isValidUsername("khaled")).toBe(true);
    expect(isValidUsername("خالد")).toBe(true);
    expect(isValidUsername("k")).toBe(false);
    expect(isValidUsername("a@b")).toBe(false);
    expect(isValidUsername("خ".repeat(16))).toBe(false);
  });
});
