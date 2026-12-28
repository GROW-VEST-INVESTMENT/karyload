import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

const metrics = [
  { key: "pendingKyc", label: "Verifications awaiting review", route: "/kyc", className: "metric-attention" },
  { key: "activeShipments", label: "Active shipments", route: "/shipments?status=ACTIVE", className: "metric-primary" },
  { key: "disputedShipments", label: "Shipments under dispute", route: "/shipments?status=DISPUTED", className: "metric-danger" },
  { key: "senders", label: "Active senders", route: "/users?role=SENDER", className: "metric-neutral" },
  { key: "transporters", label: "Active transporters", route: "/users?role=TRANSPORTER", className: "metric-neutral" },
  { key: "escrow", label: "Currencies with escrow", route: "/escrow", className: "metric-success" }
];

export default function OverviewPage() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [updatedAt, setUpdatedAt] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.overview()
      .then((data) => {
        if (cancelled) return;
        if (!data?.overview?.users || !Array.isArray(data.overview.escrow)) {
          throw new Error("The overview response is incomplete. Refresh the page or contact support.");
        }
        setOverview(data.overview);
        setUpdatedAt(new Date().toLocaleTimeString());
        setError("");
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [refreshKey]);

  return (
    <div>
      <div className="page-heading">
        <div><span className="eyebrow">Operations</span><h1>Overview</h1><p>A current snapshot of accounts, shipments, verification, and escrow activity.</p></div>
        <div className="heading-actions">
          {updatedAt && <span className="last-updated">Last updated {updatedAt}</span>}
          <button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</button>
        </div>
      </div>

      {error && <div className="inline-error" role="alert"><span>{error}</span><button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Retry</button></div>}
      {loading && !overview && <p className="loading">Loading live operations data…</p>}
      {overview && (
        <>
          <div className="metric-grid">
            {metrics.map((metric) => {
              const value = metric.key === "senders" ? overview.users.activeSenders
                : metric.key === "transporters" ? overview.users.activeTransporters
                  : metric.key === "escrow" ? overview.escrow.length
                    : overview[metric.key];
              return (
                <Link className={`metric-card ${metric.className}`} to={metric.route} key={metric.key}>
                  <span>{metric.label}</span>
                  <strong>{Number(value || 0).toLocaleString()}</strong>
                  <small>View details <span aria-hidden="true">→</span></small>
                </Link>
              );
            })}
          </div>

          <section className="panel overview-panel">
            <div className="section-heading"><div><span className="eyebrow">Finance</span><h2>Escrow held by currency</h2></div><Link to="/escrow">View ledger <span aria-hidden="true">→</span></Link></div>
            {overview.escrow.length === 0 ? <p className="empty-state">No escrow balances are currently recorded.</p> : (
              <div className="table-panel">
                <table><thead><tr><th>Currency</th><th>Recorded amount</th></tr></thead>
                  <tbody>{overview.escrow.map((item) => <tr key={item._id}><td data-label="Currency">{item._id}</td><td data-label="Recorded amount">{Number(item.heldAmount).toLocaleString()}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
