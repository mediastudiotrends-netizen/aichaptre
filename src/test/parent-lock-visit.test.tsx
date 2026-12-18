import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ParentLock } from "@/components/ParentLock";
import * as L from "@/lib/parent-lock";
vi.mock("@/lib/i18n", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
describe("parent dashboard visit", () => {
  it("requires first-time setup and rejects mismatched confirmation", async () => {
    render(<ParentLock accountId="new"><p>private dashboard</p></ParentLock>);
    expect(await screen.findByText("set_pin_title")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("pin"), { target: { value: "1234" } });
    fireEvent.change(screen.getByLabelText("confirm_password"), { target: { value: "4321" } });
    fireEvent.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "save" })).not.toBeDisabled());
    expect(L.hasPassword("new")).toBe(false);
    expect(screen.queryByText("private dashboard")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("confirm_password"), { target: { value: "1234" } });
    fireEvent.click(screen.getByRole("button", { name: "save" }));
    expect(await screen.findByText("private dashboard")).toBeInTheDocument();
  });
  it("requires password again after leaving, even with a stored unlocked session", async () => {
    await L.setPassword("1234", "parent");
    sessionStorage.setItem("aic_parent_unlocked", "1");
    const first = render(<ParentLock accountId="parent"><p>private dashboard</p></ParentLock>);
    await screen.findByText("parent_lock_title");
    expect(screen.queryByText("private dashboard")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("pin"), { target: { value: "1234" } });
    fireEvent.click(screen.getByRole("button", { name: "unlock" }));
    await screen.findByText("private dashboard");
    first.unmount();
    render(<ParentLock accountId="parent"><p>private dashboard</p></ParentLock>);
    await screen.findByText("parent_lock_title");
    expect(screen.queryByText("private dashboard")).not.toBeInTheDocument();
    expect(screen.getByLabelText("pin")).toHaveValue("");
  });
  it("never opens for failed device verification from either button", async () => {
    await L.setPassword("1234", "parent");
    vi.spyOn(L, "biometricSupported").mockResolvedValue(true);
    vi.spyOn(L, "hasBiometric").mockReturnValue(true);
    const verify = vi.spyOn(L, "verifyBiometric").mockResolvedValue(false);
    render(<ParentLock accountId="parent"><p>private dashboard</p></ParentLock>);
    await screen.findByText("parent_lock_title");
    for (const label of ["biometric_face", "biometric_fingerprint"]) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      await waitFor(() => expect(screen.getByRole("button", { name: label })).not.toBeDisabled());
      expect(screen.queryByText("private dashboard")).not.toBeInTheDocument();
    }
    expect(verify).toHaveBeenCalledTimes(2);
  });
  it("a different account must create its own password", async () => {
    await L.setPassword("1234", "existing");
    render(<ParentLock accountId="new"><p>private dashboard</p></ParentLock>);
    await screen.findByText("set_pin_title");
    expect(L.hasPassword("new")).toBe(false);
    expect(await L.checkPassword("1234", "new")).toBe(false);
  });
  it("rejects old simulated biometric records", async () => {
    localStorage.setItem("aic_parent_bio:parent", JSON.stringify({ id: "fake" }));
    localStorage.setItem("aic_parent_face", "aic_face_enrolled_123");
    expect(L.hasBiometric("parent")).toBe(false);
    expect(await L.verifyBiometric("parent")).toBe(false);
  });
});
