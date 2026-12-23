import React from "react";
import { Trans, useTranslation } from "react-i18next";

interface SignatureConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  monthName: string;
  year: number;
  loading: boolean;
  requirePin?: boolean;
  isOnline?: boolean;
  pin?: string;
  onPinChange?: (pin: string) => void;
}

const SignatureConfirmModal: React.FC<SignatureConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  monthName,
  year,
  loading,
  requirePin = false,
  isOnline = true,
  pin = "",
  onPinChange,
}) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-lg mx-4 w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center mb-4">
          <svg
            className="w-6 h-6 text-green-600 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900">
            {t("monthlySignature.modal.title")}
          </h3>
        </div>

        {/* Description */}
        <p className="text-sm text-gray-700 mb-4">
          <Trans
            i18nKey="monthlySignature.modal.description"
            values={{ month: monthName, year }}
            components={{ 1: <span className="font-semibold" /> }}
          />
        </p>

        {/* Legal text */}
        <div className="bg-gray-100 border border-gray-200 rounded-lg p-4 mb-6">
          <p className="text-xs text-gray-600">
            {t("monthlySignature.modal.legal")}
          </p>
        </div>

        {requirePin && (
          <label className="mb-6 block text-sm font-medium text-gray-700">
            {t("kiosk.signaturePin")}
            <input
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={pin}
              onChange={(event) =>
                onPinChange?.(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-xl tracking-[0.4em]"
              aria-label={t("kiosk.signaturePin")}
            />
          </label>
        )}

        {/* Buttons */}
        <div className="flex space-x-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2.5 px-4 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {t("monthlySignature.modal.cancel")}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading || (requirePin && (!isOnline || pin.length !== 6))}
            className="flex-1 py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin w-4 h-4 mr-2"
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
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                {t("monthlySignature.modal.signing")}
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                {t("monthlySignature.modal.confirm")}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SignatureConfirmModal;
