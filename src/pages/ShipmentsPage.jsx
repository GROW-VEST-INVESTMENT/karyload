import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../services/api";

const pageSize = 25;
const statuses = [
  "DRAFT", "PAYMENT_PENDING", "PAYMENT_CONFIRMED", "ESCROW_HELD", "AT_ORIGIN_HUB",
  "IN_TRANSIT", "DEPARTED_ORIGIN", "AT_BORDER_CUSTOMS", "CUSTOMS_CLEARED",
  "ARRIVED_DESTINATION_HUB", "DELIVERED", "CANCELLED", "REFUND_PENDING"
];

function humanize(value) {
  return value ? value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) : "—";
}

export default function ShipmentsPage() {
  const [searchParams] = useSearchParams();
  const [shipments, setShipments] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(() => ["ACTIVE", "ALL", "DISPUTED"].includes(searchParams.get("status")) ? searchParams.get("status") : "ACTIVE");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.shipments({ q: search.trim(), status, page, limit: pageSize });
        if (cancelled) return;
        setShipments(data.shipments);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setError("");
      } catch (requestError) {
        if (!cancelled) {
          setShipments([]);
          setTotal(0);
          setTotalPages(0);
          setError(requestError.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search ? 250 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [search, status, page, refreshKey]);

  return (
    <div>
      <div className="page-heading">
        <div><span className="eyebrow">Logistics</span><h1>Shipment management</h1><p>Track waybills, routes, assigned transporters, and delivery progress.</p></div>
        <button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</button>
      </div>
      <section className="panel">
        <div className="filter-bar">
          <label className="search-field">Search shipments
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Waybill ID, city, or country" maxLength={100} />
          </label>
          <label>Status
            <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="ACTIVE">Active shipments</option>
              <option value="DISPUTED">Under dispute</option>
              <option value="ALL">All statuses</option>
              {statuses.map((item) => <option value={item} key={item}>{humanize(item)}</option>)}
            </select>
          </label>
        </div>
        {error && <div className="inline-error" role="alert"><span>{error}</span><button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Retry</button></div>}
        <div className="table-status" aria-live="polite">{loading ? "Loading shipments…" : `${total.toLocaleString()} shipment${total === 1 ? "" : "s"}`}</div>
        <div className="table-panel">
          <table>
            <thead><tr><th>Waybill / cargo</th><th>Route</th><th>Sender</th><th>Transporter</th><th>Shipment status</th><th>Last updated</th></tr></thead>
            <tbody>
              {!loading && !error && shipments.length === 0 && <tr><td className="empty-cell" colSpan="6">No shipments match these filters.</td></tr>}
              {shipments.map((shipment) => (
                <tr key={shipment._id}>
                  <td data-label="Waybill"><strong>{shipment.publicId}</strong><span className="table-subtext">{shipment.cargo?.summary || "Cargo details unavailable"}</span></td>
                  <td data-label="Route">{shipment.origin?.city || shipment.origin?.country || "—"} <span aria-hidden="true">→</span> {shipment.destination?.city || shipment.destination?.country || "—"}<span className="table-subtext">{shipment.destination?.country || ""}</span></td>
                  <td data-label="Sender">{shipment.sender?.fullName || shipment.sender?.privacyAlias || "Account unavailable"}<span className="table-subtext">{shipment.sender?.privacyAlias || ""}</span></td>
                  <td data-label="Transporter">{shipment.transporter?.fullName || shipment.transporter?.privacyAlias || "Not assigned"}{shipment.transporter?.privacyAlias && <span className="table-subtext">{shipment.transporter.privacyAlias}</span>}</td>
                  <td data-label="Status"><span className={`status-badge ${shipment.status.toLowerCase()}`}>{humanize(shipment.status)}</span></td>
                  <td data-label="Last updated">{shipment.updatedAt ? new Date(shipment.updatedAt).toLocaleString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <span>Page {page} of {Math.max(totalPages, 1)}</span>
          <div>
            <button className="secondary-button" type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={loading || page <= 1}>Previous</button>
            <button className="secondary-button" type="button" onClick={() => setPage((current) => current + 1)} disabled={loading || page >= totalPages}>Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}
