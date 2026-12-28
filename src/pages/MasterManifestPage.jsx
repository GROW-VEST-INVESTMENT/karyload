import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

function sameCountry(left, right) {
  return String(left || "").trim().toLowerCase() === String(right || "").trim().toLowerCase();
}

function tripLabel(trip) {
  const transporter = trip.transporter?.privacyAlias || trip.transporter?.fullName || "Transporter";
  return `${transporter} · ${trip.origin.city}, ${trip.origin.country} to ${trip.destination.city}, ${trip.destination.country} · ${new Date(trip.departureAt).toLocaleDateString()}`;
}

export default function MasterManifestPage() {
  const [manifests, setManifests] = useState([]);
  const [options, setOptions] = useState({ trips: [], waybills: [] });
  const [tripPostId, setTripPostId] = useState("");
  const [waybillIds, setWaybillIds] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([api.manifests(), api.manifestOptions()])
      .then(([manifestData, optionData]) => {
        if (cancelled) return;
        setManifests(manifestData.manifests);
        setOptions(optionData);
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

  const selectedTrip = options.trips.find((trip) => trip._id === tripPostId);
  const compatibleWaybills = useMemo(() => {
    if (!selectedTrip) return [];
    return options.waybills.filter((waybill) =>
      sameCountry(waybill.origin?.country, selectedTrip.origin.country) &&
      sameCountry(waybill.destination?.country, selectedTrip.destination.country)
    );
  }, [options.waybills, selectedTrip]);

  function toggleWaybill(id) {
    setWaybillIds((current) => current.includes(id)
      ? current.filter((waybillId) => waybillId !== id)
      : [...current, id]);
  }

  async function create(event) {
    event.preventDefault();
    if (!tripPostId || waybillIds.length === 0) {
      setError("Choose an upcoming trip and at least one matching waybill.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.createManifest({ tripPostId, waybillIds });
      setTripPostId("");
      setWaybillIds([]);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-heading">
        <div><span className="eyebrow">Logistics planning</span><h1>Manifest management</h1><p>Assign eligible, hub-ready shipments to verified transporter trips.</p></div>
        <button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</button>
      </div>
      {error && <div className="inline-error" role="alert"><span>{error}</span><button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Reload data</button></div>}
      <form className="panel manifest-builder" onSubmit={create}>
        <div className="section-heading"><div><span className="eyebrow">New manifest</span><h2>Assign shipments to a trip</h2></div></div>
        {!loading && !error && options.trips.length === 0 && <p className="empty-state">No upcoming trips are available for active, verified transporters.</p>}
        <label>Eligible transporter trip
          <select value={tripPostId} onChange={(event) => { setTripPostId(event.target.value); setWaybillIds([]); }} required disabled={loading || !options.trips.length}>
            <option value="">{loading ? "Loading eligible trips…" : "Select a trip"}</option>
            {options.trips.map((trip) => <option value={trip._id} key={trip._id}>{tripLabel(trip)}</option>)}
          </select>
        </label>
        {selectedTrip && (
          <div className="corridor-summary">
            <strong>{selectedTrip.origin.country} <span aria-hidden="true">→</span> {selectedTrip.destination.country}</strong>
            <span>{selectedTrip.transporter?.fullName || selectedTrip.transporter?.privacyAlias || "Verified transporter"} · {selectedTrip.vehicleType} · Departs {new Date(selectedTrip.departureAt).toLocaleString()}</span>
          </div>
        )}
        <fieldset className="waybill-picker" disabled={!selectedTrip || loading || busy}>
          <legend>Eligible shipments {selectedTrip ? `(${compatibleWaybills.length} match this route)` : ""}</legend>
          {!selectedTrip && <p className="muted">Select a trip to see shipments that match its corridor.</p>}
          {selectedTrip && compatibleWaybills.length === 0 && <p className="muted">No unassigned shipments are eligible for this trip.</p>}
          {compatibleWaybills.map((waybill) => (
            <label className="waybill-option" key={waybill._id}>
              <input type="checkbox" checked={waybillIds.includes(waybill._id)} onChange={() => toggleWaybill(waybill._id)} />
              <span><strong>{waybill.publicId}</strong><span className="table-subtext">{waybill.cargo?.summary || "Cargo"} · {waybill.cargo?.measuredWeightKg || "Weight not recorded"} kg</span></span>
              <span>{waybill.origin?.city || waybill.origin?.country} <span aria-hidden="true">→</span> {waybill.destination?.city || waybill.destination?.country}</span>
            </label>
          ))}
        </fieldset>
        <div className="manifest-submit-row">
          <span className="muted">{waybillIds.length} shipment{waybillIds.length === 1 ? "" : "s"} selected</span>
          <button className="primary" type="submit" disabled={busy || loading || !tripPostId || waybillIds.length === 0}>{busy ? "Creating…" : "Create manifest"}</button>
        </div>
      </form>

      <section className="panel table-panel manifest-list">
        <div className="section-heading"><div><span className="eyebrow">Manifest history</span><h2>Recent manifests</h2></div></div>
        {loading && <p className="loading">Loading manifests…</p>}
        {!loading && !error && manifests.length === 0 && <p className="empty-state">No manifests exist yet.</p>}
        {!loading && manifests.length > 0 && (
          <table>
            <thead><tr><th>Manifest</th><th>Transporter</th><th>Corridor</th><th>Status</th><th>Waybills</th><th>Created</th></tr></thead>
            <tbody>{manifests.map((manifest) => (
              <tr key={manifest._id}>
                <td data-label="Manifest"><strong>{manifest.manifestNumber}</strong></td>
                <td data-label="Transporter">{manifest.transporter?.privacyAlias || manifest.transporter?.fullName || "Not assigned"}</td>
                <td data-label="Corridor">{manifest.corridor?.originCountry || "—"} <span aria-hidden="true">→</span> {manifest.corridor?.destinationCountry || "—"}</td>
                <td data-label="Status"><span className={`status-badge ${manifest.status.toLowerCase()}`}>{manifest.status.replaceAll("_", " ")}</span></td>
                <td data-label="Waybills">{manifest.waybills?.length || 0}</td>
                <td data-label="Created">{manifest.createdAt ? new Date(manifest.createdAt).toLocaleString() : "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
