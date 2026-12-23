import { afterEach, describe, expect, it, vi } from "vitest";
import type { UserData } from "../types";
import { getWorkerCredentials } from "./workerCredentials";
import { kioskRequestBody } from "./kioskRequestBody";
import { createKioskTimers } from "./kioskTimers";

describe("kiosk request credentials", () => {
  it("keeps personal credentials", () => {
    const user: UserData = {
      mode: "personal",
      email: "worker@example.com",
      password: "secret",
      workerName: "Worker",
    };
    expect(getWorkerCredentials(user)).toEqual({
      email: "worker@example.com",
      password: "secret",
    });
  });

  it("omits email/password and pins the kiosk company", () => {
    expect(
      kioskRequestBody(
        { email: "ignored", password: "ignored", company_id: "other", action: "entry" },
        "kiosk-company",
      ),
    ).toEqual({ company_id: "kiosk-company", action: "entry" });
  });

  it("does the same for multipart requests", () => {
    const form = new FormData();
    form.set("email", "ignored");
    form.set("password", "ignored");
    form.set("company_id", "other");
    expect(kioskRequestBody(form, "kiosk-company")).toBe(form);
    expect([...form.entries()]).toEqual([["company_id", "kiosk-company"]]);
  });
});

describe("kiosk session timers", () => {
  afterEach(() => vi.useRealTimers());

  it("logs out after idle and auto-closes a record unless continued", () => {
    vi.useFakeTimers();
    const onIdle = vi.fn();
    const onRecordTimeout = vi.fn();
    const timers = createKioskTimers(onIdle, onRecordTimeout);

    timers.resetIdle();
    vi.advanceTimersByTime(59_000);
    expect(onIdle).not.toHaveBeenCalled();
    timers.resetIdle();
    vi.advanceTimersByTime(59_000);
    expect(onIdle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(onIdle).toHaveBeenCalledOnce();

    timers.startRecordTimeout();
    timers.continueAfterRecord();
    vi.advanceTimersByTime(5_000);
    expect(onRecordTimeout).not.toHaveBeenCalled();

    timers.startRecordTimeout();
    vi.advanceTimersByTime(5_000);
    expect(onRecordTimeout).toHaveBeenCalledOnce();
    timers.clear();
  });
});
