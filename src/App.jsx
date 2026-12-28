import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { api, setAdminRole, setAdminToken } from "./services/api";
import AdminLayout from "./layouts/AdminLayout";
import OverviewPage from "./pages/OverviewPage";
import UsersPage from "./pages/UsersPage";
import ShipmentsPage from "./pages/ShipmentsPage";
import HubIntakePage from "./pages/HubIntakePage";
import MasterManifestPage from "./pages/MasterManifestPage";
import KycReviewPage from "./pages/KycReviewPage";
import EscrowLedgerPage from "./pages/EscrowLedgerPage";
import PrivacyReviewPage from "./pages/PrivacyReviewPage";

const rememberedIdentifierKey = "karyload_admin_identifier";

function LoginIcon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true
  };

  if (name === "mail") {
    return (
      <svg {...common} stroke="none">
        <rect x="2" y="4.5" width="20" height="15" rx="2" fill="currentColor" />
        <path d="m3 6 9 6.5L21 6" fill="none" stroke="#fff" strokeWidth="2" />
      </svg>
    );
  }
  if (name === "lock") {
    return (
      <svg {...common}>
        <path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" strokeWidth="3" />
        <rect x="4" y="9" width="16" height="12" rx="2" fill="currentColor" stroke="none" />
        <circle cx="12" cy="14.5" r="1.5" fill="#fff" stroke="none" />
        <path d="M12 16v2" stroke="#fff" strokeWidth="1.5" />
      </svg>
    );
  }
  if (name === "eye") {
    return <svg {...common}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>;
  }
  if (name === "eye-off") {
    return <svg {...common}><path d="m3 3 18 18" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3.1 3.9" /><path d="M6.6 6.6C3.6 8.4 2 12 2 12s3.5 7 10 7c1.1 0 2.1-.2 3-.5" /></svg>;
  }
  if (name === "shield") {
    return (
      <svg {...common}>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" fill="currentColor" stroke="none" />
        <path d="m9 12 2 2 4-4" fill="none" stroke="#fff" strokeWidth="2" />
      </svg>
    );
  }
  return <svg {...common}><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" /></svg>;
}

function KaryloadMark() {
  return (
    <svg className="login-logo-mark" viewBox="0 0 78 68" role="img" aria-label="Karyload">
      <path d="M21 3h29L22 34h17L20 64H2L21 3Z" fill="currentColor" />
      <path d="M54 3h23L52 32l25 32H51L35 45l16-22 3-20Z" fill="#52D995" />
      <path d="m3 64 18-27 13 9-13 18H3Z" fill="currentColor" />
      <path d="m39 34 10-14 8 8-11 15-7-9Z" fill="#07502D" />
    </svg>
  );
}

function LoginPage({ onLogin }) {
  const [identifier, setIdentifier] = useState(() => localStorage.getItem(rememberedIdentifierKey) || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  async function login(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await api.login(identifier.trim(), password);
      if (!["ADMIN", "HUB_AGENT"].includes(data.user.role)) {
        setError("This account is not authorized to access the operations workspace.");
        return;
      }
      if (rememberMe) localStorage.setItem(rememberedIdentifierKey, identifier.trim());
      else localStorage.removeItem(rememberedIdentifierKey);
      setAdminToken(data.token);
      setAdminRole(data.user.role);
      onLogin(data.user.role);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand-panel" aria-label="Karyload operations">
        <div className="login-brand-content">
          <div className="login-wordmark">
            <KaryloadMark />
            <h1>Karyload</h1>
            <p>OPERATIONS</p>
          </div>
          <div className="login-brand-copy">
            <h2>One workspace for your operations.</h2>
            <p>Monitor shipments, support customers, and keep every hub moving.</p>
          </div>
        </div>
      </section>

      <section className="login-content">
        <form className="login-panel" onSubmit={login}>
          <div className="secure-access"><LoginIcon name="shield" size={18} /><span>Protected access</span></div>
          <div className="login-heading">
            <h2>Sign in</h2>
            <p>Use your Karyload account to continue.</p>
          </div>

          <div className="login-fields">
            <div className="login-field">
              <label className="field-label" htmlFor="admin-identifier">Email address or phone number</label>
              <div className="login-input-wrap">
                <LoginIcon name="mail" size={20} />
                <input
                  id="admin-identifier"
                  type={identifier.includes("@") ? "email" : "text"}
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="name@example.com"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <label className="field-label" htmlFor="admin-password">Password</label>
              <div className="login-input-wrap">
                <LoginIcon name="lock" size={20} />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  className="password-visibility"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <LoginIcon name={showPassword ? "eye-off" : "eye"} size={20} />
                </button>
              </div>
            </div>
          </div>

          <div className="login-options">
            <label className="remember-option">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => {
                  setRememberMe(event.target.checked);
                  if (!event.target.checked) localStorage.removeItem(rememberedIdentifierKey);
                }}
              />
              <span>Remember my identifier on this device</span>
            </label>
            <button
              className="forgot-password"
              type="button"
              onClick={() => setNotice("Password resets are managed by your system administrator.")}
            >
              Need help signing in?
            </button>
          </div>

          {error && <p className="login-error" role="alert">{error}</p>}
          {notice && <p className="login-notice" role="status">{notice}</p>}

          <button className="login-submit" type="submit" disabled={busy}>
            <LoginIcon name="signin" size={21} />
            <span>{busy ? "Signing in…" : "Sign in"}</span>
          </button>
        </form>
      </section>
    </main>
  );
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(localStorage.getItem("karyload_admin_token")));
  const [role, setRole] = useState(() => localStorage.getItem("karyload_admin_role") || "");
  const [sessionLoading, setSessionLoading] = useState(Boolean(localStorage.getItem("karyload_admin_token")));
  const [sessionError, setSessionError] = useState("");
  const [sessionAttempt, setSessionAttempt] = useState(0);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    setSessionLoading(true);
    setSessionError("");
    api.me()
      .then(({ user }) => {
        if (cancelled) return;
        if (!["ADMIN", "HUB_AGENT"].includes(user.role)) {
          setAdminToken(null);
          setAuthenticated(false);
          setRole("");
          return;
        }
        setRole(user.role);
        setAdminRole(user.role);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error.status === 401) {
          setAdminToken(null);
          setAuthenticated(false);
          setRole("");
        } else {
          setSessionError(error.message);
        }
      })
      .finally(() => {
        if (!cancelled) setSessionLoading(false);
      });
    return () => { cancelled = true; };
  }, [authenticated, sessionAttempt]);

  if (authenticated && sessionLoading) return <main className="session-state">Restoring your session…</main>;
  if (authenticated && sessionError) {
    return (
      <main className="session-state">
        <p className="error">{sessionError}</p>
        <button className="primary" onClick={() => setSessionAttempt((attempt) => attempt + 1)}>Retry</button>
      </main>
    );
  }
  if (!authenticated) {
    return <LoginPage onLogin={(nextRole) => { setRole(nextRole); setAuthenticated(true); }} />;
  }
  const isAdmin = role === "ADMIN";

  return (
    <Routes>
      <Route element={<AdminLayout role={role} onLogout={() => { setRole(""); setAuthenticated(false); }} />}>
        <Route path="/" element={isAdmin ? <OverviewPage /> : <Navigate to="/hub" replace />} />
        <Route path="/users" element={isAdmin ? <UsersPage /> : <Navigate to="/hub" replace />} />
        <Route path="/shipments" element={isAdmin ? <ShipmentsPage /> : <Navigate to="/hub" replace />} />
        <Route path="/hub" element={<HubIntakePage />} />
        <Route path="/manifests" element={isAdmin ? <MasterManifestPage /> : <Navigate to="/hub" replace />} />
        <Route path="/kyc" element={isAdmin ? <KycReviewPage /> : <Navigate to="/hub" replace />} />
        <Route path="/escrow" element={isAdmin ? <EscrowLedgerPage /> : <Navigate to="/hub" replace />} />
        <Route path="/privacy" element={isAdmin ? <PrivacyReviewPage /> : <Navigate to="/hub" replace />} />
      </Route>
      <Route path="*" element={<Navigate to={isAdmin ? "/" : "/hub"} replace />} />
    </Routes>
  );
}
