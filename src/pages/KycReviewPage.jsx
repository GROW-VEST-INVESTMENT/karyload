import { useEffect, useState } from "react";
import { api } from "../services/api";

function humanize(value) {
  return value ? value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) : "—";
}

export default function KycReviewPage() {
  const [users, setUsers] = useState([]);
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.pendingKyc()
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users);
        setError("");
      })
      .catch((requestError) => {
        if (!cancelled) {
          setUsers([]);
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [refreshKey]);

  async function review(user, status) {
    const rejectionReason = rejectionReasons[user._id]?.trim();
    if (status === "REJECTED" && (!rejectionReason || rejectionReason.length < 4)) {
      setError("Enter a clear reason before declining this submission.");
      return;
    }
    setBusyId(user._id);
    setError("");
    setSuccess("");
    try {
      await api.reviewKyc(user._id, { status, rejectionReason: status === "REJECTED" ? rejectionReason : undefined });
      setSuccess(`${user.fullName}'s identity verification was ${status === "VERIFIED" ? "approved" : "declined"}.`);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div>
      <div className="page-heading">
        <div><span className="eyebrow">Compliance</span><h1>Identity verification</h1><p>Review submitted identity documents and record a decision for each applicant.</p></div>
        <button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</button>
      </div>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {success && <p className="inline-success" role="status">{success}</p>}
      <section className="panel table-panel">
        <div className="table-status" aria-live="polite">{loading ? "Loading applications…" : `${users.length} application${users.length === 1 ? "" : "s"} awaiting review`}</div>
        {loading && <p className="loading">Loading applications awaiting review…</p>}
        {!loading && !error && users.length === 0 && <p className="empty-state">There are no identity verification applications awaiting review.</p>}
        {!loading && users.length > 0 && (
          <table>
            <thead><tr><th>Applicant</th><th>Role / contact</th><th>Identity evidence</th><th>Decision</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td data-label="Applicant"><strong>{user.fullName}</strong><span className="table-subtext">{user.privacyAlias || "Karyload ID pending"}</span></td>
                  <td data-label="Role / contact">{humanize(user.role)}<span className="table-subtext">{user.phone || "Phone not provided"}</span></td>
                  <td data-label="Identity evidence">
                    <div>{user.kyc?.documentType || "Document"}{" "}
                      {user.kyc?.documentUrl && <a href={user.kyc.documentUrl} target="_blank" rel="noreferrer">View document</a>}
                      {user.kyc?.licenseUrl && !user.kyc?.documentUrl && <a href={user.kyc.licenseUrl} target="_blank" rel="noreferrer">View licence</a>}
                    </div>
                    {user.kyc?.vehiclePlate && <div className="table-subtext">Vehicle registration: {user.kyc.vehiclePlate}</div>}
                    {user.kyc?.corridorDetails?.length > 0 && <div className="table-subtext">Operating routes: {user.kyc.corridorDetails.join(", ")}</div>}
                    {user.kyc?.vehiclePhotoUrls?.map((url, index) => (
                      <a className="evidence-link" key={`${user._id}-vehicle-${index}`} href={url} target="_blank" rel="noreferrer">Vehicle photo {index + 1}</a>
                    ))}
                  </td>
                  <td data-label="Decision">
                    <div className="kyc-review-controls">
                      <button className="approve" disabled={busyId === user._id} onClick={() => review(user, "VERIFIED")}>{busyId === user._id ? "Saving…" : "Approve"}</button>
                      <input
                        aria-label={`Rejection reason for ${user.fullName}`}
                        value={rejectionReasons[user._id] || ""}
                        onChange={(event) => setRejectionReasons((current) => ({ ...current, [user._id]: event.target.value }))}
                        placeholder="Reason required to decline"
                        maxLength={500}
                      />
                      <button className="reject" disabled={busyId === user._id || (rejectionReasons[user._id] || "").trim().length < 4} onClick={() => review(user, "REJECTED")}>Decline</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
