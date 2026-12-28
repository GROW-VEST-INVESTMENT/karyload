import { NavLink, Outlet } from "react-router-dom";
import { setAdminToken } from "../services/api";

const navigation = [
  { to: "/", label: "Overview", icon: "overview", adminOnly: true, end: true },
  { to: "/users", label: "User directory", icon: "users", adminOnly: true },
  { to: "/shipments", label: "Shipments", icon: "shipments", adminOnly: true },
  { to: "/hub", label: "Hub intake", icon: "hub" },
  { to: "/manifests", label: "Master manifests", icon: "manifests", adminOnly: true },
  { to: "/kyc", label: "Identity verification", icon: "verification", adminOnly: true },
  { to: "/escrow", label: "Escrow ledger", icon: "ledger", adminOnly: true },
  { to: "/privacy", label: "Privacy review", icon: "privacy", adminOnly: true }
];

function NavigationIcon({ name }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true
  };

  const paths = {
    overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="4" rx="1.5" /><rect x="13.5" y="10.5" width="7" height="10" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    users: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 20v-1.5A4.5 4.5 0 0 1 8 14h2a4.5 4.5 0 0 1 4.5 4.5V20" /><path d="M16 5.2a3.2 3.2 0 0 1 0 6.2M17 14h.5a3.5 3.5 0 0 1 3.5 3.5V20" /></>,
    shipments: <><path d="m3 7 9-4 9 4-9 4-9-4Z" /><path d="M3 7v10l9 4 9-4V7M12 11v10M7.5 5l9 4" /></>,
    hub: <><path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6M8 10h.01M16 10h.01" /></>,
    manifests: <><path d="M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1-1.5Z" /><path d="M14 4v4h4M9 13h6M9 17h6" /></>,
    verification: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    ledger: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h3" /></>,
    privacy: <><path d="M2.5 12s3.3-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.3 6.5-9.5 6.5S2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.5" /></>
  };

  return <svg {...common}>{paths[name]}</svg>;
}

export default function AdminLayout({ role, onLogout }) {
  function logout() {
    setAdminToken(null);
    onLogout();
  }
  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand"><span className="brand-mark">K</span><span>Karyload</span></div>
          <span className="brand-subtitle">Operations workspace</span>
        </div>
        <p className="sidebar-caption">{role === "ADMIN" ? "ADMINISTRATION" : "HUB OPERATIONS"}</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.filter((item) => role === "ADMIN" || !item.adminOnly).map((item) => (
            <NavLink to={item.to} end={item.end} key={item.to}>
              <NavigationIcon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="role-summary">
            <span className="role-avatar" aria-hidden="true">{role === "ADMIN" ? "A" : "H"}</span>
            <span><small>Signed in as</small><strong>{role === "ADMIN" ? "Administrator" : "Hub agent"}</strong></span>
          </div>
          <button className="logout" type="button" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="main-content"><Outlet /></main>
    </div>
  );
}
