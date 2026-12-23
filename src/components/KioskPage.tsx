import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import apiService from "../services/api";
import type { KioskDevice, KioskLoginResponse } from "../types";
import LoginLanguageSelector from "./LoginLanguageSelector";

interface KioskPageProps {
  appName: string;
  appLogo?: string;
  onLogin: (session: KioskLoginResponse) => void;
}

const KioskPage: React.FC<KioskPageProps> = ({ appName, appLogo, onLogin }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [device, setDevice] = useState<KioskDevice | null>(null);
  const [loadingDevice, setLoadingDevice] = useState(true);
  const [deviceCheckFailed, setDeviceCheckFailed] = useState(false);
  const [activationCode, setActivationCode] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );

  useEffect(() => {
    const updateOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!apiService.hasKioskDeviceToken()) {
      setLoadingDevice(false);
      return () => {
        active = false;
      };
    }
    apiService.getKioskDevice()
      .then((result) => {
        if (!active) return;
        if (result.status !== "active") {
          apiService.clearKioskDeviceToken();
          setError(t("kiosk.deviceRevoked"));
          return;
        }
        setDevice(result);
      })
      .catch(() => {
        if (!active) return;
        if (apiService.hasKioskDeviceToken()) {
          setDeviceCheckFailed(true);
          setError(t("kiosk.deviceUnavailable"));
        } else {
          setError(t("kiosk.deviceRevoked"));
        }
      })
      .finally(() => {
        if (active) setLoadingDevice(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  const retryDeviceCheck = async () => {
    if (!isOnline) return;
    setDeviceCheckFailed(false);
    setLoadingDevice(true);
    setError(null);
    try {
      const result = await apiService.getKioskDevice();
      if (result.status !== "active") {
        apiService.clearKioskDeviceToken();
        setError(t("kiosk.deviceRevoked"));
      } else {
        setDevice(result);
      }
    } catch {
      if (apiService.hasKioskDeviceToken()) {
        setDeviceCheckFailed(true);
        setError(t("kiosk.deviceUnavailable"));
      }
    } finally {
      setLoadingDevice(false);
    }
  };

  useEffect(() => {
    if (!retryAt) return;
    const update = () => {
      const seconds = Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
      setSecondsLeft(seconds);
      if (!seconds) setRetryAt(null);
    };
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [retryAt]);

  const handleActivate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isOnline || activationCode.trim().length !== 8) return;
    setError(null);
    setLoading(true);
    try {
      await apiService.activateKiosk(activationCode.trim().toUpperCase());
      const activatedDevice = await apiService.getKioskDevice();
      setDevice(activatedDevice);
      setActivationCode("");
    } catch (err) {
      if (apiService.hasKioskDeviceToken()) {
        setDeviceCheckFailed(true);
        setError(t("kiosk.deviceUnavailable"));
      } else {
        setError(err instanceof Error ? err.message : t("kiosk.activationError"));
      }
    } finally {
      setLoading(false);
      setLoadingDevice(false);
    }
  };

  const handlePinSubmit = async (enteredPin = pin) => {
    if (enteredPin.length !== 6 || loading || secondsLeft > 0) return;
    setError(null);
    setLoading(true);
    try {
      onLogin(await apiService.loginKiosk(enteredPin));
      setPin("");
    } catch (err) {
      const retryAfter = (err as Error & { retryAfterSeconds?: number })
        .retryAfterSeconds;
      if (retryAfter) {
        setRetryAt(Date.now() + retryAfter * 1000);
      }
      setPin("");
      setError(err instanceof Error ? err.message : t("kiosk.pinError"));
    } finally {
      setLoading(false);
    }
  };

  const addDigit = (digit: string) => {
    if (loading || secondsLeft > 0) return;
    setError(null);
    const next = pin.length < 6 ? pin + digit : pin;
    setPin(next);
    if (next.length === 6) void handlePinSubmit(next);
  };

  const removeDigit = () => setPin((current) => current.slice(0, -1));

  const content = loadingDevice ? (
    <p className="py-10 text-center text-gray-600">{t("common.loading")}</p>
  ) : deviceCheckFailed ? (
    <button
      type="button"
      onClick={retryDeviceCheck}
      disabled={!isOnline || loading}
      className="w-full rounded-lg border border-blue-600 px-4 py-3 font-semibold text-blue-700 disabled:opacity-50"
    >
      {t("common.retry")}
    </button>
  ) : device ? (
    <>
      <p className="text-center text-gray-600">{device.company_name}</p>
      <h2 className="mt-2 text-center text-xl font-semibold text-gray-900">
        {t("kiosk.enterPin")}
      </h2>
      <div
        className="my-6 flex justify-center gap-3"
        aria-label={t("kiosk.pinEntry")}
        aria-live="polite"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <span
            key={index}
            className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-blue-600"
          >
            {pin.length > index && (
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            )}
          </span>
        ))}
      </div>
      {secondsLeft > 0 ? (
        <p className="mb-4 text-center text-amber-700" role="status">
          {t("kiosk.retryCountdown", { seconds: secondsLeft })}
        </p>
      ) : null}
      <div className="mx-auto grid max-w-sm grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "delete"].map((key) => (
          <button
            key={key}
            type="button"
            onClick={() =>
              key === "clear"
                ? setPin("")
                : key === "delete"
                  ? removeDigit()
                  : addDigit(key)
            }
            disabled={loading || secondsLeft > 0 || !isOnline}
            aria-label={
              key === "clear"
                ? t("kiosk.clearPin")
                : key === "delete"
                  ? t("kiosk.deletePinDigit")
                  : key
            }
            className="h-16 rounded-xl border border-gray-200 bg-white text-2xl font-semibold text-gray-900 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {key === "clear"
              ? t("kiosk.clear")
              : key === "delete"
                ? "⌫"
                : key}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => navigate("/")}
        className="mt-6 w-full text-center text-sm font-medium text-blue-700 hover:text-blue-900"
      >
        {t("kiosk.personalLogin")}
      </button>
    </>
  ) : (
    <form onSubmit={handleActivate} className="space-y-4">
      <h2 className="text-center text-xl font-semibold text-gray-900">
        {t("kiosk.activateTitle")}
      </h2>
      <label htmlFor="activation-code" className="sr-only">
        {t("kiosk.activationCode")}
      </label>
      <input
        id="activation-code"
        value={activationCode}
        onChange={(event) =>
          setActivationCode(event.target.value.toUpperCase().slice(0, 8))
        }
        placeholder={t("kiosk.activationPlaceholder")}
        autoComplete="one-time-code"
        maxLength={8}
        required
        disabled={loading}
        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-xl uppercase tracking-[0.3em] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
      />
      <button
        type="submit"
        disabled={loading || !isOnline || activationCode.trim().length !== 8}
        className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? t("common.processing") : t("kiosk.activate")}
      </button>
      <button
        type="button"
        onClick={() => navigate("/")}
        className="w-full text-center text-sm font-medium text-blue-700 hover:text-blue-900"
      >
        {t("kiosk.personalLogin")}
      </button>
    </form>
  );

  return (
    <main className="min-h-screen bg-[#f5f5f5] px-4 py-8">
      <div className="mx-auto max-w-md">
        <div className="mb-5 flex justify-end">
          <LoginLanguageSelector />
        </div>
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-7 text-center">
            {appLogo && <img className="mx-auto mb-4 h-14 w-auto" src={appLogo} alt={appName} />}
            <h1 className="text-2xl font-bold text-gray-900">{appName}</h1>
            <p className="mt-1 text-sm text-gray-600">{t("kiosk.title")}</p>
          </div>
          {!isOnline && (
            <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800" role="status">
              {t("kiosk.offline")}
            </p>
          )}
          {error && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
              {error}
            </p>
          )}
          {content}
        </section>
      </div>
    </main>
  );
};

export default KioskPage;
