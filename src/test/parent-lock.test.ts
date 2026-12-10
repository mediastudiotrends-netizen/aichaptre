import { describe, it, expect, beforeEach } from "vitest";
import { setPassword, checkPassword, hasPassword } from "@/lib/parent-lock";

describe("parent password", () => {
  beforeEach(() => localStorage.clear());
  it("accepts the right password and rejects others", async () => {
    await setPassword("1234");
    expect(hasPassword()).toBe(true);
    expect(await checkPassword("1234")).toBe(true);
    expect(await checkPassword("0000")).toBe(false);
  });
  it("after changing, old password no longer works", async () => {
    await setPassword("1234");
    await setPassword("abcd");
    expect(await checkPassword("1234")).toBe(false);
    expect(await checkPassword("abcd")).toBe(true);
  });
});
