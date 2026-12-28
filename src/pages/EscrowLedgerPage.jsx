import { useEffect, useState } from "react";
import { api } from "../services/api";

const pageSize = 25;
const stages = ["ESCROW_HELD", "MOBILIZATION_RELEASED", "FINAL_RELEASED", "REFUNDED", "DISPUTE_HELD"];

function humanize(value) {
  return value ? value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) : "—";
}

function formatAmount(amount, currency) {
  const formatted = Number(amount).toLocaleString(undefined, { maximumFractionDigits: 2 });
  return `${currency || ""} ${formatted}`.trim();
}

export default function EscrowLedgerPage() {
  const [ledger, setLedger] = useState([]);
  const [search, setSearch] = useState("");
  const [state, setState] = useState("ALL");
  const [stage, setStage] = useState("ALL");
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
        const data = await api.escrow({ q: search.trim(), state, stage, page, limit: pageSize });
        if (cancelled) return;
        setLedger(data.ledger);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setError("");
      } catch (requestError) {
        if (!cancelled) {
          setLedger([]);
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
  }, [search, state, stage, page, refreshKey]);

  return (
    <div>
      <div className="page-heading">
        <div><span className="eyebrow">Finance</span><h1>Escrow ledger</h1><p>Review payment, release, refund, and dispute records. This ledger is read-only.</p></div>
        <button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</button>
      </div>
      <section className="panel">
        <div className="filter-bar">
          <label className="search-field">Search ledger
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Waybill ID or provider reference" maxLength={100} />
          </label>
          <label>Payment status<select value={state} onChange={(event) => { setState(event.target.value); setPage(1); }}>
            <option value="ALL">All states</option><option value="PENDING">Pending</option><option value="COMPLETED">Completed</option><option value="FAILED">Failed</option>
          </select></label>
          <label>Stage<select value={stage} onChange={(event) => { setStage(event.target.value); setPage(1); }}>
            <option value="ALL">All stages</option>{stages.map((item) => <option value={item} key={item}>{humanize(item)}</option>)}
          </select></label>
        </div>
        {error && <div className="inline-error" role="alert"><span>{error}</span><button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Retry</button></div>}
        <div className="table-status" aria-live="polite">{loading ? "Loading ledger…" : `${total.toLocaleString()} transaction${total === 1 ? "" : "s"} matching filters`}</div>
        <div className="table-panel">
          <table>
            <thead><tr><th>Waybill / reference</th><th>Provider</th><th>Stage</th><th>Amount</th><th>State</th><th>Recorded</th></tr></thead>
            <tbody>
              {!loading && !error && ledger.length === 0 && <tr><td className="empty-cell" colSpan="6">No transactions match these filters.</td></tr>}
              {ledger.map((item) => (
                <tr key={item._id}>
                  <td data-label="Waybill / reference"><strong>{item.waybill?.publicId || "Unknown waybill"}</strong><span className="table-subtext reference-text">{item.providerReference || "No provider reference"}</span></td>
                  <td data-label="Provider">{item.provider || "—"}</td>
                  <td data-label="Stage">{humanize(item.stage)}</td>
                  <td data-label="Amount">{formatAmount(item.amount, item.currency)}</td>
                  <td data-label="State"><span className={`status-badge ${item.state.toLowerCase()}`}>{humanize(item.state)}</span></td>
                  <td data-label="Recorded">{item.createdAt ? new Date(item.createdAt).toLocaleString() : "—"}</td>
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
