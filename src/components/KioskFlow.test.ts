// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  status: "logged_out" as "logged_out" | "logged_in",
  activateKiosk: vi.fn(),
  getKioskDevice: vi.fn(),
  loginKiosk: vi.fn(),
  logoutKiosk: vi.fn(),
  getWorkerCompanies: vi.fn(),
  getCurrentStatus: vi.fn(),
  getAvailablePauseTypes: vi.fn(),
  createTimeRecord: vi.fn(),
  hasKioskDeviceToken: vi.fn(),
}));

vi.mock("../services/api", () => ({
  default: mock,
}));

vi.mock("../i18n/language", () => ({ applyProfileLanguage: vi.fn() }));
vi.mock("../i18n/sessionLanguage", () => ({ unlockSessionLanguage: vi.fn() }));
vi.mock("../services/errors", () => ({ onSubscriptionBlocked: () => () => {} }));
vi.mock("./LoginLanguageSelector", () => ({ default: () => null }));
vi.mock("./InAppLanguageSelector", () => ({ default: () => null }));
vi.mock("./Footer", () => ({ default: () => null }));

vi.mock("react-i18next", async () => {
  const ReactModule = await import("react");
  const labels: Record<string, string> = {
    "kiosk.title": "Kiosk",
    "kiosk.activateTitle": "Activate kiosk",
    "kiosk.activationCode": "Activation code",
    "kiosk.activationPlaceholder": "ABCDEFGH",
    "kiosk.activate": "Activate",
    "kiosk.personalLogin": "Personal login",
    "kiosk.enterPin": "Enter PIN",
    "kiosk.pinEntry": "PIN entry",
    "kiosk.clear": "Clear",
    "kiosk.clearPin": "Clear PIN",
    "kiosk.deletePinDigit": "Delete digit",
    "kiosk.continueUsing": "Continue using",
    "kiosk.continue": "Continue using",
    "kiosk.greeting": "Hello, {{name}}",
    "dashboard.logout": "Logout",
    "dashboard.title": "Time tracking",
    "dashboard.menu.timeRecord": "Create time record",
    "timeRecord.title": "Time record",
    "timeRecord.clockIn": "Clock in",
    "timeRecord.createdTitle": "Record created",
    "common.loading": "Loading",
    "common.loadingCompanies": "Loading companies",
    "common.noCompanies": "No companies",
  };
  const t = (key: string, values?: Record<string, string>) =>
    (labels[key] ?? key).replace(
      /\{\{(\w+)\}\}/g,
      (_, name: string) => values?.[name] ?? "",
    );
  return {
    useTranslation: () => ({
      t,
      i18n: { language: "en" },
    }),
    Trans: ({ children }: { children: React.ReactNode }) =>
      ReactModule.createElement(ReactModule.Fragment, null, children),
    initReactI18next: { type: "3rdParty", init: () => {} },
  };
});

import App from "../App";

describe("kiosk flow", () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: true,
    });
    window.localStorage.clear();
    window.localStorage.setItem("openjornada_privacy_accepted:worker-1", "yes");
    window.history.replaceState({}, "", "/kiosk");
    mock.status = "logged_out";
    mock.hasKioskDeviceToken.mockImplementation(() =>
      Boolean(window.localStorage.getItem("kiosk_device_token")),
    );
    mock.activateKiosk.mockImplementation(async () => {
      window.localStorage.setItem("kiosk_device_token", "device-token");
    });
    mock.getKioskDevice.mockResolvedValue({
      id: "device-1",
      name: "Front desk",
      company_id: "company-1",
      company_name: "Acme",
      status: "active",
    });
    mock.loginKiosk.mockResolvedValue({
      session_token: "worker-session",
      worker_id: "worker-1",
      worker_display_name: "Ada Worker",
      company: { id: "company-1", name: "Acme" },
    });
    mock.logoutKiosk.mockResolvedValue(undefined);
    mock.getWorkerCompanies.mockResolvedValue([
      { id: "company-1", name: "Acme", created_at: "2025-01-01" },
    ]);
    mock.getCurrentStatus.mockImplementation(async () => ({
      worker_id: "worker-1",
      worker_name: "Ada Worker",
      company_id: "company-1",
      company_name: "Acme",
      status: mock.status,
    }));
    mock.getAvailablePauseTypes.mockResolvedValue([]);
    mock.createTimeRecord.mockImplementation(async () => {
      mock.status = "logged_in";
      return {
        id: "record-1",
        worker_id: "worker-1",
        record_type: "entry",
        timestamp: "2025-01-01T08:00:00Z",
        recorded_by: "kiosk",
      };
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("activates, signs in by PIN, records entry and returns to the PIN screen after 5 seconds", async () => {
    await act(async () => root.render(React.createElement(App)));
    const code = container.querySelector<HTMLInputElement>("#activation-code");
    expect(code).not.toBeNull();
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    await act(async () => {
      setter?.call(code, "ABCDEFGH");
      code?.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const activationForm = container.querySelector("form");
    await act(async () => {
      activationForm?.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
    });
    expect(window.localStorage.getItem("kiosk_device_token")).toBe(
      "device-token",
    );
    expect(container.textContent).toContain("Enter PIN");

    for (const digit of "123456") {
      await act(async () => {
        container
          .querySelector<HTMLButtonElement>(`button[aria-label="${digit}"]`)
          ?.click();
      });
    }
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mock.loginKiosk).toHaveBeenCalledWith("123456");
    expect(container.textContent).toContain("Clock in");
    expect(container.textContent).toContain("Ada Worker");

    const back = [...container.querySelectorAll("button")].find((button) =>
      button.textContent?.includes("common.backToMenu"),
    );
    await act(async () => back?.click());
    expect(container.textContent).not.toContain("dashboard.menu.settings");
    expect(container.textContent).not.toContain("settings.pin.regenerate");
    const timeRecordMenuItem = [...container.querySelectorAll("button")].find(
      (button) => button.textContent?.includes("Create time record"),
    );
    await act(async () => timeRecordMenuItem?.click());
    const clockIn = [...container.querySelectorAll("button")].find((button) =>
      button.textContent?.includes("Clock in"),
    );
    await act(async () => clockIn?.click());
    expect(mock.createTimeRecord).toHaveBeenCalledOnce();
    expect(container.textContent).toContain("Record created");
    expect(container.textContent).toContain("Continue using");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    expect(mock.logoutKiosk).toHaveBeenCalledOnce();
    expect(container.textContent).toContain("Enter PIN");
    expect(window.localStorage.getItem("kiosk_device_token")).toBe(
      "device-token",
    );
  });

  it("shows the privacy notice to each kiosk worker even if another worker accepted it", async () => {
    window.localStorage.clear();
    window.localStorage.setItem("kiosk_device_token", "device-token");
    window.localStorage.setItem("openjornada_privacy_accepted", "yes");
    window.localStorage.setItem("openjornada_privacy_accepted:worker-2", "yes");
    await act(async () => root.render(React.createElement(App)));
    for (const digit of "123456") {
      await act(async () => {
        container
          .querySelector<HTMLButtonElement>(`button[aria-label="${digit}"]`)
          ?.click();
      });
    }
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(container.textContent).toContain("privacy.title");

    const accept = [...container.querySelectorAll("button")].find((button) =>
      button.textContent?.includes("privacy.accept"),
    );
    expect(accept).toBeDefined();
    await act(async () => accept?.click());
    expect(
      window.localStorage.getItem("openjornada_privacy_accepted:worker-1"),
    ).not.toBeNull();
    expect(container.textContent).not.toContain("privacy.title");
  });
});
