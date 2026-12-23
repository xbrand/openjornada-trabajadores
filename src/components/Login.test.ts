import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import apiService from "../services/api";
import Login from "./Login";

vi.mock("../services/api", () => ({
  default: { hasKioskDeviceToken: vi.fn() },
}));
vi.mock("../services/auth", () => ({ authService: { validateWorker: vi.fn() } }));
vi.mock("./LoginLanguageSelector", () => ({
  default: () => React.createElement("span"),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("personal login kiosk link", () => {
  beforeEach(() => vi.clearAllMocks());

  const renderLogin = () =>
    renderToStaticMarkup(
      React.createElement(Login, {
        onLogin: vi.fn(),
        onForgotPassword: vi.fn(),
        onGoKiosk: vi.fn(),
        appName: "OpenJornada",
      }),
    );

  it("shows the kiosk link only when a device token exists", () => {
    vi.mocked(apiService.hasKioskDeviceToken).mockReturnValue(false);
    expect(renderLogin()).not.toContain("kiosk.goToKiosk");

    vi.mocked(apiService.hasKioskDeviceToken).mockReturnValue(true);
    expect(renderLogin()).toContain("kiosk.goToKiosk");
  });
});
