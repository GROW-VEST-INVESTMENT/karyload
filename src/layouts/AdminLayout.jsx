import { NavLink, Outlet } from "react-router-dom";
import { setAdminToken } from "../services/api";

export default function AdminLayout({ role, onLogout }) {
  function logout() {
    setAdminToken(null);
    onLogout();
  }
  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">K</span><span>Karyload</span></div>
        <p className="sidebar-caption">{role === "ADMIN" ? "CONTROL TOWER" : "HUB OPERATIONS"}</p>
        <nav aria-label="Admin navigation">
          {role === "ADMIN" && (
            <>
              <NavLink to="/" end>Overview</NavLink>
              <NavLink to="/users">People</NavLink>
              <NavLink to="/shipments">Shipments</NavLink>
            </>
          )}
          <NavLink to="/hub">Hub intake</NavLink>
          {role === "ADMIN" && (
            <>
              <NavLink to="/manifests">Master manifests</NavLink>
              <NavLink to="/kyc">KYC review</NavLink>
              <NavLink to="/escrow">Escrow ledger</NavLink>
              <NavLink to="/privacy">Message privacy</NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-footer">
          <span className="role-label">{role === "ADMIN" ? "Administrator" : "Hub agent"}</span>
          <button className="logout" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="main-content"><Outlet /></main>
    </div>
  );
}
