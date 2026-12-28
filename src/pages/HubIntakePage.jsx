import { useEffect, useState } from "react";
import { api } from "../services/api";

const maxPhotoSize = 3 * 1024 * 1024;

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The selected photo could not be read."));
    };
    reader.onerror = () => reject(new Error("The selected photo could not be read."));
    reader.readAsDataURL(file);
  });
}

export default function HubIntakePage() {
  const [eligibleWaybills, setEligibleWaybills] = useState([]);
  const [search, setSearch] = useState("");
  const [publicId, setPublicId] = useState("");
  const [weight, setWeight] = useState("");
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [sealNumber, setSealNumber] = useState("");
  const [photoOne, setPhotoOne] = useState("");
  const [photoTwo, setPhotoTwo] = useState("");
  const [approved, setApproved] = useState(true);
  const [inspectionNote, setInspectionNote] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingWaybills, setLoadingWaybills] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(async () => {
      setLoadingWaybills(true);
      try {
        const data = await api.hubEligible(search.trim());
        if (cancelled) return;
        setEligibleWaybills(data.waybills);
        setPublicId((current) => data.waybills.some((waybill) => waybill.publicId === current) ? current : "");
        setLookupError("");
      } catch (requestError) {
        if (!cancelled) setLookupError(requestError.message);
      } finally {
        if (!cancelled) setLoadingWaybills(false);
      }
    }, search ? 250 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [search, refreshKey]);

  const selectedWaybill = eligibleWaybills.find((waybill) => waybill.publicId === publicId);

  async function handlePhotoChange(event, setPhoto) {
    const file = event.target.files?.[0];
    if (!file) {
      setPhoto("");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      event.target.value = "";
      setError("Choose a JPG, PNG, or WebP image for the intake evidence.");
      return;
    }
    if (file.size > maxPhotoSize) {
      event.target.value = "";
      setError("Each intake photo must be 3 MB or smaller.");
      return;
    }
    try {
      setPhoto(await readPhoto(file));
      setError("");
    } catch (photoError) {
      event.target.value = "";
      setError(photoError.message);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    setResult("");
    try {
      const data = await api.hubIntake({
        publicId: publicId.trim().toUpperCase(),
        measuredWeightKg: Number(weight),
        dimensionsCm: { length: Number(length), width: Number(width), height: Number(height) },
        sealNumber: sealNumber.trim(),
        photos: [photoOne, photoTwo],
        approved,
        inspectionNote: inspectionNote.trim()
      });
      form.reset();
      setPublicId("");
      setWeight("");
      setLength("");
      setWidth("");
      setHeight("");
      setSealNumber("");
      setPhotoOne("");
      setPhotoTwo("");
      setInspectionNote("");
      const statusLabel = data.waybill.status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
      setResult(`Intake recorded for waybill ${data.waybill.publicId}. Current status: ${statusLabel}.`);
      setRefreshKey((key) => key + 1);
      setFormKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-heading">
        <div><span className="eyebrow">Hub operations</span><h1>Shipment intake</h1><p>Record arrival inspections, confirm measurements, and attach supporting evidence.</p></div>
        <button className="secondary-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loadingWaybills}>{loadingWaybills ? "Refreshing…" : "Refresh queue"}</button>
      </div>

      <form className="panel hub-intake-form" onSubmit={handleSubmit} key={formKey}>
        <div className="section-heading"><div><span className="eyebrow">Inspection record</span><h2>Inspect an arriving shipment</h2></div></div>
        <div className="filter-bar hub-waybill-search">
          <label className="search-field">Search waybills
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search KL-12345" maxLength={100} />
          </label>
          <label>Shipment awaiting intake
            <select value={publicId} onChange={(event) => setPublicId(event.target.value)} required disabled={loadingWaybills}>
              <option value="">{loadingWaybills ? "Loading eligible waybills…" : "Select a waybill"}</option>
              {eligibleWaybills.map((waybill) => <option value={waybill.publicId} key={waybill._id}>{waybill.publicId} · {waybill.cargo?.summary || "Cargo"}</option>)}
            </select>
          </label>
        </div>
        <p className="form-hint">The queue displays up to 100 results. Search by waybill ID to locate another shipment.</p>
        {!loadingWaybills && !lookupError && eligibleWaybills.length === 0 && <p className="empty-state">No shipments are currently awaiting hub intake.</p>}
        {lookupError && <p className="inline-error" role="alert">{lookupError}</p>}
        {selectedWaybill && (
          <div className="corridor-summary">
            <strong>{selectedWaybill.origin?.city || selectedWaybill.origin?.country || "Origin"} <span aria-hidden="true">→</span> {selectedWaybill.destination?.city || selectedWaybill.destination?.country || "Destination"}</strong>
            <span>{selectedWaybill.cargo?.summary} · Declared {selectedWaybill.cargo?.declaredWeightKg} kg</span>
          </div>
        )}

        <div className="form-grid">
          <label>Measured weight (kg)<input type="number" min="0.01" step="0.01" value={weight} onChange={(event) => setWeight(event.target.value)} required /></label>
          <label>Length (cm)<input type="number" min="0.01" step="0.01" value={length} onChange={(event) => setLength(event.target.value)} required /></label>
          <label>Width (cm)<input type="number" min="0.01" step="0.01" value={width} onChange={(event) => setWidth(event.target.value)} required /></label>
          <label>Height (cm)<input type="number" min="0.01" step="0.01" value={height} onChange={(event) => setHeight(event.target.value)} required /></label>
          <label>Inspection decision<select value={approved ? "approved" : "rejected"} onChange={(event) => setApproved(event.target.value === "approved")}>
            <option value="approved">Accept shipment</option>
            <option value="rejected">Flag for dispute</option>
          </select></label>
          {approved && <label>Security seal number<input minLength={4} maxLength={80} value={sealNumber} onChange={(event) => setSealNumber(event.target.value)} required /></label>}
          <label>Inspection photo 1 (max 3 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => handlePhotoChange(event, setPhotoOne)} required /></label>
          <label>Inspection photo 2 (max 3 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => handlePhotoChange(event, setPhotoTwo)} required /></label>
          <label className="wide">{approved ? "Inspection notes (optional)" : "Reason for dispute"}
            <textarea value={inspectionNote} onChange={(event) => setInspectionNote(event.target.value)} maxLength={500} minLength={approved ? undefined : 4} required={!approved} placeholder={approved ? "Record any relevant condition or handling details." : "Explain why the shipment cannot be accepted."} />
          </label>
        </div>
        {error && <p className="inline-error" role="alert">{error}</p>}
        {result && <p className="inline-success" role="status">{result}</p>}
        <div className="manifest-submit-row">
          <span className="muted">Two inspection photos are required for every intake record.</span>
          <button className="primary" type="submit" disabled={busy || loadingWaybills || !publicId || !photoOne || !photoTwo}>{busy ? "Submitting…" : approved ? "Submit intake record" : "Submit dispute"}</button>
        </div>
      </form>
    </div>
  );
}
