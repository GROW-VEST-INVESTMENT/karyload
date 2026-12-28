import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../services/api";

const pageSize = 25;

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

function humanize(value) {
  return value ? value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) : "—";
}

export default function UsersPage() {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState(() => ["SENDER", "TRANSPORTER"].includes(searchParams.get("role")) ? searchParams.get("role") : "ALL");
  const [status, setStatus] = useState("ALL");
  const [kycStatus, setKycStatus] = useState("ALL");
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
        const data = await api.users({ q: search.trim(), role, status, kycStatus, page, limit: pageSize });
        if (cancelled) return;
        setUsers(data.users);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setError("");
      } catch (requestError) {
        if (!cancelled) {
          setUsers([]);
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
  }, [search, role, status, kycStatus, page, refreshKey]);

  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  return (
    <div>
      <div className="page-heading">
        <div><span className="eyebrow">Accounts</span><h1>User directory</h1><p>Search sender and transporter accounts and review their verification and account status.</p></div>
        <button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</button>
      </div>

      <section className="panel">
        <div className="filter-bar">
          <label className="search-field">Search users
            <input value={search} onChange={(event) => updateFilter(setSearch, event.target.value)} placeholder="Name, email, phone, or Karyload ID" maxLength={100} />
          </label>
          <label>User type
            <select value={role} onChange={(event) => updateFilter(setRole, event.target.value)}>
              <option value="ALL">All roles</option>
              <option value="SENDER">Senders</option>
              <option value="TRANSPORTER">Transporters</option>
            </select>
          </label>
          <label>Account status
            <select value={status} onChange={(event) => updateFilter(setStatus, event.target.value)}>
              <option value="ALL">All accounts</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
          <label>Verification status
            <select value={kycStatus} onChange={(event) => updateFilter(setKycStatus, event.target.value)}>
              <option value="ALL">All verification statuses</option>
              <option value="NOT_SUBMITTED">Not submitted</option>
              <option value="PENDING">Pending review</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </label>
        </div>

        {error && <div className="inline-error" role="alert"><span>{error}</span><button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Retry</button></div>}
        <div className="table-status" aria-live="polite">{loading ? "Loading accounts…" : `${total.toLocaleString()} account${total === 1 ? "" : "s"}`}</div>
        <div className="table-panel">
          <table>
            <thead><tr><th>User / public ID</th><th>User type</th><th>Contact details</th><th>Phone verification</th><th>Identity verification</th><th>Account status</th><th>Registration date</th></tr></thead>
            <tbody>
              {!loading && !error && users.length === 0 && <tr><td className="empty-cell" colSpan="7">{total === 0 && role === "ALL" && status === "ALL" && kycStatus === "ALL" && !search ? "No user accounts have been registered yet." : "No users match the selected filters."}</td></tr>}
              {users.map((user) => (
                <tr key={user._id}>
                  <td data-label="User / public ID"><strong>{user.fullName}</strong><span className="table-subtext">{user.privacyAlias || "Public ID pending"}</span></td>
                  <td data-label="User type"><span className={`role-badge ${user.role.toLowerCase()}`}>{humanize(user.role)}</span></td>
                  <td data-label="Contact details"><span>{user.email || "Email not provided"}</span><span className="table-subtext">{user.phone || "Phone not provided"}</span></td>
                  <td data-label="Phone verification">{user.phone ? (user.phoneVerified ? "Verified" : "Unverified") : "—"}</td>
                  <td data-label="Identity verification"><span className={`status-badge ${user.kyc?.status?.toLowerCase() || "not_submitted"}`}>{humanize(user.kyc?.status || "NOT_SUBMITTED")}</span></td>
                  <td data-label="Account status"><span className={`status-badge ${user.isActive ? "active" : "inactive"}`}>{user.isActive ? "Active" : "Inactive"}</span></td>
                  <td data-label="Registration date">{formatDate(user.createdAt)}</td>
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
