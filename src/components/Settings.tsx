import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import apiService from "../services/api";
import { getWorkerLanguagePref, applyProfileLanguage, applyExplicitChoice, type WorkerLocaleProfile } from "../i18n/language";
import { isSupportedLocale, type SupportedLocale } from "../i18n/config";
import { activeLocale } from "../i18n";
import { isSessionLanguageLocked } from "../i18n/sessionLanguage";
import { useKiosk } from "../contexts/KioskContext";

interface SettingsProps {
  email: string;
  password: string;
  onBack: () => void;
}

const AUTO_CHOICE = "auto";

type LanguageChoice = SupportedLocale | typeof AUTO_CHOICE;

const Settings: React.FC<SettingsProps> = ({ email, password, onBack }) => {
  const { t } = useTranslation();
  const { isKiosk } = useKiosk();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Idioma de la interfaz (tarea 8.4: selector autoservicio del worker) ---
  // Con bloqueo de sesión (cambio rápido in-app) se muestra el idioma
  // efectivo, no la preferencia del servidor; si difieren, el flujo de guardado
  // (contraseña) queda listo para persistir el idioma actual en el perfil.
  const [langChoice, setLangChoice] = useState<LanguageChoice>(
    isSessionLanguageLocked()
      ? activeLocale()
      : getWorkerLanguagePref() ?? AUTO_CHOICE,
  );
  const [langPassword, setLangPassword] = useState("");
  const [langSaving, setLangSaving] = useState(false);
  const [langSuccess, setLangSuccess] = useState(false);
  const [langError, setLangError] = useState<string | null>(null);
  const [pinLoading, setPinLoading] = useState(false);
  const [generatedPin, setGeneratedPin] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    // Lee el perfil para saber si hay preferencia explícita (`language`) y el
    // idioma de la empresa (`notification_language`, solo herencia: la webapp
    // del trabajador NO edita el idioma de notificaciones de la empresa).
    let active = true;
    apiService
      .getWorkerProfile(email, password)
      .then(async (p) => {
        await applyProfileLanguage(p);
        if (!active) return;
        setLangChoice(
          isSessionLanguageLocked()
            ? activeLocale()
            : isSupportedLocale(p.language)
              ? p.language
              : AUTO_CHOICE,
        );
      })
      .catch(() => {
        // Sin perfil (p. ej. offline): el selector sigue operativo; la cadena
        // de herencia se re-resolverá al iniciar sesión de nuevo.
      });
    return () => {
      active = false;
    };
  }, [email, password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validaciones en el cliente
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError(t("settings.fieldsRequired"));
      return;
    }

    if (newPassword.length < 6) {
      setError(t("settings.tooShort"));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t("settings.mismatch"));
      return;
    }

    if (currentPassword !== password) {
      setError(t("settings.wrongCurrent"));
      return;
    }

    if (currentPassword === newPassword) {
      setError(t("settings.sameAsCurrent"));
      return;
    }

    setLoading(true);

    try {
      await apiService.changePassword({
        email,
        current_password: currentPassword,
        new_password: newPassword,
      });

      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // Auto-dismiss success message after 5 seconds
      setTimeout(() => {
        setSuccess(false);
      }, 5000);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("settings.changeError");
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleLangChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as LanguageChoice;
    setLangChoice(value);
    setLangError(null);
    setLangSuccess(false);
    setLangPassword("");
  };

  const langDirty =
    langChoice !== (getWorkerLanguagePref() ?? AUTO_CHOICE);

  const handleSaveLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    setLangError(null);
    setLangSuccess(false);

    if (!langPassword) {
      setLangError(t("settings.language.confirm"));
      return;
    }

    setLangSaving(true);
    try {
      const choice = langChoice === AUTO_CHOICE ? null : langChoice;
      const response = await apiService.updateWorkerLanguage(
        email,
        langPassword,
        choice,
      );
      const newProfile: WorkerLocaleProfile = {
        language: response.language,
        notification_language: response.notification_language,
      };
      await applyExplicitChoice(choice, newProfile);
      setLangPassword("");
      setLangSuccess(true);
      setTimeout(() => setLangSuccess(false), 5000);
    } catch (err) {
      setLangError(
        err instanceof Error ? err.message : t("settings.language.error"),
      );
    } finally {
      setLangSaving(false);
    }
  };

  const handleRegeneratePin = async () => {
    if (isKiosk) return;
    setPinLoading(true);
    setPinError(null);
    setGeneratedPin(null);
    try {
      const result = await apiService.regenerateWorkerPin(email, password);
      setGeneratedPin(result.pin);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : t("settings.pin.error"));
    } finally {
      setPinLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        onClick={onBack}
        className="flex items-center text-gray-600 hover:text-gray-900 font-medium transition-colors"
        disabled={loading}
      >
        <svg
          className="w-5 h-5 mr-2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        {t("common.backToMenu")}
      </button>

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <svg
              className="w-5 h-5 text-gray-500 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            {t("settings.title")}
          </h3>
        </div>

        <div className="px-6 py-6 space-y-6">
          {/* Account Information */}
          <div className="border-b border-gray-200 pb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              {t("settings.accountInfo")}
            </h4>
            <div className="flex items-center text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-200">
              <svg
                className="w-4 h-4 mr-2 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <span className="truncate">
                <span className="font-medium">{t("settings.emailLabel")}</span> {email}
              </span>
            </div>
          </div>

          {/* Language Form */}
          <form onSubmit={handleSaveLanguage} className="border-b border-gray-200 pb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-4">
              {t("settings.language.title")}
            </h4>
            <p className="text-sm text-gray-600 mb-1">
              {t("settings.language.description")}
            </p>
            <p className="text-xs text-gray-500 mb-3">
              {t("settings.language.sessionNote")}
            </p>

            <select
              value={langChoice}
              onChange={handleLangChange}
              disabled={langSaving}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:border-blue-500 mb-3"
            >
              <option value={AUTO_CHOICE}>{t("settings.language.auto")}</option>
              <option value="es">{t("settings.language.es")}</option>
              <option value="en">{t("settings.language.en")}</option>
              <option value="ca">{t("settings.language.ca")}</option>
            </select>

            {langDirty && (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="language-password"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    {t("settings.language.confirm")}
                  </label>
                  <input
                    type="password"
                    id="language-password"
                    autoComplete="current-password"
                    value={langPassword}
                    onChange={(e) => setLangPassword(e.target.value)}
                    placeholder={t("settings.language.passwordPlaceholder")}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:border-blue-500"
                    disabled={langSaving}
                    required
                  />
                </div>

                {langError && (
                  <div
                    className="p-4 text-sm text-red-800 rounded-lg bg-red-50 border border-red-200"
                    role="alert"
                  >
                    {langError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={langSaving || !langPassword}
                  className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg focus:outline-none focus:shadow-outline disabled:opacity-50 disabled:cursor-not-allowed w-full transition-colors"
                >
                  {langSaving
                    ? t("settings.language.saving")
                    : t("settings.language.save")}
                </button>
              </div>
            )}

            {langSuccess && (
              <div
                className="mt-3 p-4 text-sm text-green-800 rounded-lg bg-green-50 border border-green-200"
                role="status"
              >
                {t("settings.language.success")}
              </div>
            )}
          </form>

          {!isKiosk && (
            <section className="border-b border-gray-200 py-6" aria-labelledby="pin-title">
              <h4 id="pin-title" className="text-base font-semibold text-gray-900">
                {t("settings.pin.title")}
              </h4>
              <p className="mt-1 text-sm text-gray-600">{t("settings.pin.description")}</p>
              {pinError && <p className="mt-3 text-sm text-red-700" role="alert">{pinError}</p>}
              <button
                type="button"
                onClick={handleRegeneratePin}
                disabled={pinLoading}
                className="mt-4 rounded-lg border border-blue-600 px-4 py-2 font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
              >
                {pinLoading ? t("common.processing") : t("settings.pin.regenerate")}
              </button>
            </section>
          )}

          {/* Change Password Form */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-4">
              {t("settings.changePassword")}
            </h4>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="current-password"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  {t("settings.currentPassword")}
                </label>
                <input
                  type="password"
                  id="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:border-blue-500"
                  placeholder={t("settings.currentPasswordPlaceholder")}
                  disabled={loading}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  {t("settings.newPassword")}
                </label>
                <input
                  type="password"
                  id="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:border-blue-500"
                  placeholder={t("settings.newPasswordPlaceholder")}
                  disabled={loading}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  {t("settings.confirmPassword")}
                </label>
                <input
                  type="password"
                  id="confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:border-blue-500"
                  placeholder={t("settings.confirmPasswordPlaceholder")}
                  disabled={loading}
                  required
                />
              </div>

              {success && (
                <div
                  className="p-4 text-sm text-green-800 rounded-lg bg-green-50 border border-green-200 flex items-start"
                  role="alert"
                >
                  <svg
                    className="w-5 h-5 mr-2 flex-shrink-0"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>
                    {t("settings.success")}
                  </span>
                </div>
              )}

              {error && (
                <div
                  className="p-4 text-sm text-red-800 rounded-lg bg-red-50 border border-red-200 flex items-start"
                  role="alert"
                >
                  <svg
                    className="w-5 h-5 mr-2 flex-shrink-0"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start">
                  <svg
                    className="w-5 h-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div className="text-sm text-blue-800">
                    <p className="font-semibold mb-1">{t("settings.requirementsTitle")}</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>{t("settings.requirementMin")}</li>
                      <li>{t("settings.requirementDifferent")}</li>
                    </ul>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg focus:outline-none focus:shadow-outline disabled:opacity-50 disabled:cursor-not-allowed w-full transition-colors flex items-center justify-center"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    {t("settings.submitting")}
                  </>
                ) : (
                  <>
                    <svg
                      className="w-5 h-5 mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                      />
                    </svg>
                    {t("settings.submit")}
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
      {generatedPin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="generated-pin-title"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
            <h4 id="generated-pin-title" className="text-lg font-semibold text-gray-900">
              {t("settings.pin.title")}
            </h4>
            <p className="mt-2 text-sm text-gray-600">{t("settings.pin.description")}</p>
            <p className="mt-4 rounded-lg bg-green-50 p-3 font-mono text-2xl font-bold tracking-widest text-green-800" role="status">
              {generatedPin}
            </p>
            <button
              type="button"
              onClick={() => setGeneratedPin(null)}
              className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
