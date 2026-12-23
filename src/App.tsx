import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { config } from './config';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';
import AccessDenied from './components/AccessDenied';
import apiService from './services/api';
import { applyProfileLanguage } from './i18n/language';
import { unlockSessionLanguage } from './i18n/sessionLanguage';
import { onSubscriptionBlocked } from './services/errors';
import KioskPage from './components/KioskPage';
import type { KioskLoginResponse, UserData } from './types';

function MainApp() {
  const appName = config.appName;
  const appLogo = config.appLogo;
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  // Set document title with app name (re-runs when the UI language changes)
  useEffect(() => {
    document.title = t('app.documentTitle', { appName });
  }, [t, appName, i18n.language]);

  const [user, setUser] = useState<UserData | null>(null);
  const [subscriptionBlocked, setSubscriptionBlocked] = useState(false);

  // Bloqueo de suscripción: cubre ambos caminos (login vía fetch y acciones vía axios).
  useEffect(() => {
    return onSubscriptionBlocked(() => setSubscriptionBlocked(true));
  }, []);

  useEffect(() => {
    const handleRevokedDevice = () => {
      if (user?.mode === 'kiosk') {
        setUser(null);
        navigate('/kiosk');
      }
    };
    const handleExpiredSession = () => {
      if (user?.mode === 'kiosk') {
        setUser(null);
        navigate('/kiosk');
      }
    };
    window.addEventListener('kiosk-device-revoked', handleRevokedDevice);
    window.addEventListener('kiosk-session-expired', handleExpiredSession);
    return () => {
      window.removeEventListener('kiosk-device-revoked', handleRevokedDevice);
      window.removeEventListener('kiosk-session-expired', handleExpiredSession);
    };
  }, [navigate, user]);

  const handleLogin = (email: string, password: string, workerName: string) => {
    apiService.clearKioskSession();
    setUser({ mode: 'personal', email, password, workerName });
    navigate('/');

    // Inicialización del idioma tras login (tarea 8.2): cadena
    // worker.language ?? empresa.notification_language ?? navegador ?? es.
    // En frío se arranca con el espejo de localStorage; el perfil corrige aquí.
    void (async () => {
      try {
        const profile = await apiService.getWorkerProfile(email, password);
        await applyProfileLanguage(profile);
      } catch {
        // Sin perfil (offline, credenciales caducadas...): se mantiene el
        // idioma ya resuelto en el arranque (localStorage/navegador/es).
      }
    })();
  };

  const handleKioskLogin = (session: KioskLoginResponse) => {
    setUser({
      mode: 'kiosk',
      sessionToken: session.session_token,
      workerId: session.worker_id,
      workerName: session.worker_display_name,
      companyId: session.company.id,
      company: session.company,
    });
    navigate('/kiosk');
  };

  const handleLogout = async () => {
    const wasKiosk = user?.mode === 'kiosk';
    if (wasKiosk) {
      try {
        await apiService.logoutKiosk();
      } catch {
        apiService.clearKioskSession();
      }
    }
    // Only the session language lock is cleared; the device hint stays so a
    // fresh cold start keeps the same semantics (login selector behaviour).
    unlockSessionLanguage();
    setUser(null);
    navigate(wasKiosk ? '/kiosk' : '/');
  };

  const handleForgotPassword = () => {
    navigate('/forgot-password');
  };

  const handleGoKiosk = () => navigate('/kiosk');

  const handleBackToLogin = () => {
    navigate('/');
  };

  if (subscriptionBlocked) {
    return <AccessDenied appName={appName} />;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          user?.mode === 'kiosk' ? (
            <Navigate to="/kiosk" replace />
          ) : user ? (
            <Dashboard
              userData={user}
              appName={appName}
              onLogout={handleLogout}
            />
          ) : (
            <Login
              onLogin={handleLogin}
              onForgotPassword={handleForgotPassword}
              onGoKiosk={handleGoKiosk}
              appName={appName}
              appLogo={appLogo}
            />
          )
        }
      />
      <Route
        path="/kiosk"
        element={
          user?.mode === 'kiosk' ? (
            <Dashboard
              userData={user}
              appName={appName}
              onLogout={handleLogout}
            />
          ) : (
            <KioskPage
              appName={appName}
              appLogo={appLogo}
              onLogin={handleKioskLogin}
            />
          )
        }
      />
      <Route
        path="/forgot-password"
        element={
          user?.mode === 'kiosk' ? <Navigate to="/kiosk" replace /> :
            <ForgotPassword
              onBack={handleBackToLogin}
              appName={appName}
              appLogo={appLogo}
            />
        }
      />
      <Route
        path="/reset-password/:token"
        element={
          user?.mode === 'kiosk'
            ? <Navigate to="/kiosk" replace />
            : <ResetPassword appName={appName} appLogo={appLogo} />
        }
      />
    </Routes>
  );
}

function App() {
  const basePath = import.meta.env.VITE_BASE_PATH || '/';

  return (
    <BrowserRouter basename={basePath}>
      <MainApp />
    </BrowserRouter>
  );
}

export default App;
