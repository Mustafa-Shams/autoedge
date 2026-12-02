import { useState } from "react";
import { Link } from "react-router-dom";
import { processAcquisition } from "../../api/tradeInsApi";
import { useAuth } from "../../hooks/useAuth";
import { hasModuleAccess } from "../../utils/staffAccess";
import { formatCurrency, formatDateTime } from "../../utils/formatters";
import { moneyInputValue } from "../../utils/listText";
import { Alert, Button, VinInput } from "../../ui/kit";
import { VIN_MESSAGE } from "../../utils/vin";
import FormField from "../../components/common/FormField";
import Disclosure from "../../components/common/Disclosure";

/* Acquisition panel (Phase 9c): same steps, field names, rules and requests; kit fields, disclosures and alerts. */
const money = (e) => { e.target.value = moneyInputValue(e.target.value); };
const check = "mt-0.5 h-5 w-5 shrink-0 accent-accent";

export default function AcquisitionPanel({ trade, refresh }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const a = trade.acquisition;
  if (!a) return null;
  const editable = hasModuleAccess(user, "trade_ins", true);
  async function submit(event, action) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (data.appointment) data.appointment = new Date(data.appointment).toISOString();
    if (data.settlement === "") delete data.settlement;
    if (action === "intake") {
      data.ownership_verified = data.ownership_verified === "on";
      data.condition_verified = data.condition_verified === "on";
    }
    if (data.photos_and_details_verified) data.photos_and_details_verified = true;
    setBusy(true);
    setError("");
    try { const result = await processAcquisition(trade.trade_in_id, { ...data, action, version: a.version }); await refresh(result.data); }
    catch (err) { const msg = err.response?.data?.detail; setError(typeof msg === "string" ? msg : "Check the form and try again."); }
    finally { setBusy(false); }
  }
  return (
    <section aria-label={a.listing_id ? "Resale listing" : "Trade-in acquisition"} className="space-y-3 rounded-ae border border-line bg-ink/[0.02] p-4">
      <h3 className="ae-label text-ink-muted">{a.listing_id ? "Resale listing" : "Trade-in acquisition"}</h3>
      <div className="space-y-1.5 text-sm text-ink">
        {trade.deal_id && hasModuleAccess(user, "sales") && <p><Link className="ae-link font-semibold" to={`/deals/${trade.deal_id}`}>Deal #{trade.deal_id}</Link></p>}
        {a.inspection_at && <p>Inspection · <span className="ae-tabular">{formatDateTime(a.inspection_at)}</span></p>}
        {a.value && <p>{a.findings} · <span className="ae-tabular">{formatCurrency(a.value)}</span> · {a.version === a.approved_version ? "Customer agreed" : "Awaiting customer agreement"}</p>}
        {a.stock_unit_id && <p>Stock unit #{a.stock_unit_id} · {a.returned ? "Returned" : a.listing_id ? "Published" : "Private inventory"}</p>}
        {a.checked && <p>Ownership checked · {a.ownership_reference} · <span className="ae-tabular">{Number(a.odometer_km).toLocaleString("en-US")} km</span> · terms version {a.intake_version}</p>}
        {a.received && <p>{a.returned ? "Returned to customer" : "Physical intake recorded"}</p>}
        {a.settled_amount != null && <p>Separate payment <span className="ae-tabular">{formatCurrency(a.settled_amount)}</span> · {a.settlement_reference}</p>}
        {!a.listing_id && trade.status === "Completed" && a.received && !a.ready_for_resale && <p className="text-ink-muted">Resale can proceed after the linked purchase is collected or standalone payment is recorded.</p>}
        {a.listing_id && <p><Link className="ae-link font-semibold" to={`/vehicles/${a.listing_id}`}>View inventory record</Link></p>}
      </div>

      {editable && trade.status === "Accepted" && !a.version && (
        <form className="space-y-3" onSubmit={e => submit(e, "schedule")}>
          <FormField label="Inspection appointment" required><input required className="input" type="datetime-local" name="appointment" /></FormField>
          <Button type="submit" size="sm" loading={busy}>Save inspection appointment</Button>
        </form>
      )}
      {editable && trade.status === "Accepted" && a.inspection_at && (!a.received || user.role === "manager") && (
        <Disclosure summary="Record inspection or revise terms">
          <form className="space-y-3" onSubmit={e => submit(e, "inspect")}>
            <FormField label="Inspection findings" required><textarea className="input" name="findings" minLength={3} required defaultValue={a.findings || ""} placeholder="e.g. Minor scratches on the rear bumper" /></FormField>
            <FormField label="Verified acquisition value" required><input className="input" type="number" min=".01" step=".01" name="value" defaultValue={a.value || trade.offered_value} required onBlur={money} /></FormField>
            {user.role === "manager" && <>
              <FormField label="Excess to settle separately" required><input className="input" type="number" min="0" step=".01" name="excess" defaultValue={a.excess || 0} required onBlur={money} /></FormField>
              <FormField label="Separate settlement terms"><textarea className="input" name="settlement" defaultValue={a.settlement || ""} placeholder="e.g. Paid by bank transfer within 3 days" /></FormField>
            </>}
            <Button type="submit" size="sm" loading={busy}>Send terms for customer approval</Button>
          </form>
        </Disclosure>
      )}
      {editable && ["Accepted", "Completed"].includes(trade.status) && !a.listing_id && !a.returned && a.version > 0 && a.version === a.approved_version && !a.checked && (
        <Disclosure summary="Confirm physical intake" defaultOpen>
          <form className="space-y-3" onSubmit={e => submit(e, "intake")}>
            <VinInput variant="boxed" label="VIN on trade-in" name="vin" required pattern="[A-HJ-NPR-Z0-9]{17}" title={VIN_MESSAGE}
              hint={trade.vin ? `Read it from the car. The customer gave ${trade.vin}.` : "Read it from the car."} />
            <FormField label="Ownership document reference" required><input name="ownership_reference" className="input" maxLength={100} required placeholder="e.g. REG-55821" /></FormField>
            <FormField label="Verified odometer (km)" required><input name="odometer_km" className="input" type="number" min="0" max="9999999" defaultValue={trade.mileage_km} required /></FormField>
            <label className="flex items-start gap-2 text-sm text-ink"><input type="checkbox" name="ownership_verified" required className={check} /> I matched the ownership documents, seller and physical VIN.</label>
            <label className="flex items-start gap-2 text-sm text-ink"><input type="checkbox" name="condition_verified" required className={check} /> I checked the physical condition against the approved inspection.</label>
            <Button type="submit" size="sm" loading={busy}>Confirm physical intake</Button>
          </form>
        </Disclosure>
      )}
      {editable && user.role === "manager" && a.received && trade.status === "Accepted" && (
        <Disclosure summary="Acquire without a showroom purchase">
          <form className="space-y-3" onSubmit={e => submit(e, "acquisition-payment")}>
            <FormField label="Amount paid to customer" required><input className="input" name="amount" type="number" min=".01" step=".01" required placeholder="e.g. 9500.00" onBlur={money} /></FormField>
            <FormField label="Separate payment receipt" required><input className="input" name="reference" maxLength={100} required placeholder="e.g. RCPT-2207" /></FormField>
            <Button type="submit" size="sm" loading={busy}>Record acquisition payment</Button>
          </form>
        </Disclosure>
      )}
      {a.ready_for_resale && editable && hasModuleAccess(user, "vehicles", true) && (
        <Disclosure summary="Prepare resale listing">
          <form className="space-y-3" onSubmit={e => submit(e, "publish")}>
            <p className="text-sm font-semibold text-ink">{a.title}</p>
            <FormField label="Retail description" required><textarea className="input" name="description" required defaultValue={a.description} /></FormField>
            <FormField label="Preparation cost" required><input className="input" type="number" min="0" step=".01" name="preparation_cost" required placeholder="e.g. 350.00" onBlur={money} /></FormField>
            <FormField label="Retail price" required><input className="input" type="number" min=".01" step=".01" name="retail_price" required placeholder="e.g. 12900.00" onBlur={money} /></FormField>
            <label className="flex items-start gap-2 text-sm text-ink"><input type="checkbox" name="photos_and_details_verified" required className={check} /> I verified photos, details and availability.</label>
            <Button type="submit" size="sm" loading={busy}>Publish one used vehicle</Button>
          </form>
        </Disclosure>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </section>
  );
}
