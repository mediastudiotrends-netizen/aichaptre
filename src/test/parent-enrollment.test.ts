import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerBiometric, setPassword } from "@/lib/parent-lock";
beforeEach(() => localStorage.clear());
describe("parent enrollment authorization", () => {
  it("rejects missing parent authorization before using the device", async () => { await setPassword("parent-secret", "parent"); await expect(registerBiometric("parent", undefined, "parent")).rejects.toThrow(); });
  it("rejects the old magic-password bypass", async () => { await setPassword("parent-secret", "parent"); await expect(registerBiometric("parent", "biometric_auth_secret", "parent")).rejects.toThrow(); });
  it("rejects another account's password", async () => { await setPassword("parent-secret", "parent"); await expect(registerBiometric("parent", "parent-secret", "child")).rejects.toThrow(); });
});
