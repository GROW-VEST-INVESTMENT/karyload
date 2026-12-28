import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function PrivacyReviewPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.antiLeakage()
      .then((data) => {
        if (cancelled) return;
        setMessages(data.messages);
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
        <div><span className="eyebrow">Trust & safety</span><h1>Message privacy</h1><p>Review the 300 most recent messages where personal contact details were automatically redacted.</p></div>
        <button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>Refresh</button>
      </div>
      <section className="panel">
        <div className="privacy-note"><strong>Privacy by design</strong><span>Only redacted message text is shown here. Original contact details are not stored.</span></div>
        {error && <div className="inline-error" role="alert"><span>{error}</span><button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Try again</button></div>}
        <div className="table-status" aria-live="polite">{loading ? "Loading privacy events…" : `${messages.length} recent event${messages.length === 1 ? "" : "s"}`}</div>
        {loading && <p className="loading">Loading privacy events…</p>}
        {!loading && !error && messages.length === 0 && <p className="empty-state">No redacted message events have been recorded.</p>}
        {!loading && !error && messages.length > 0 && (
          <div className="privacy-list">
            {messages.map((message) => (
              <article className="privacy-event" key={message._id}>
                <div className="privacy-event-heading">
                  <div><strong>{message.sender?.privacyAlias || "Karyload user"}</strong><span className="table-subtext">{message.sender?.role || "Account"} · {message.type || "TEXT"}</span></div>
                  <time dateTime={message.createdAt}>{message.createdAt ? new Date(message.createdAt).toLocaleString() : "—"}</time>
                </div>
                <p>{message.text}</p>
                <span className="privacy-event-foot">Contact details redacted before storage</span>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
