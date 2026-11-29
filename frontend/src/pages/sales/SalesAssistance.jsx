import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../api/axiosInstance";
import { formatCurrency } from "../../utils/formatters";
import { Alert, Button } from "../../ui/kit";
import Panel from "../../components/common/Panel";
import FormField from "../../components/common/FormField";
import Disclosure from "../../components/common/Disclosure";
import ErrorState from "../../components/common/ErrorState";
import LoadingSpinner from "../../components/common/LoadingSpinner";

/* Sales assistance (Phase 9b): same ownership rules and requests; kit panel, fields and alerts. */
export default function SalesAssistance({ customer, vehicle, user, commission }) {
  const [owner, setOwner] = useState("");
  const [source, setSource] = useState("walk-in");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const url = "/api/v1/sales/assistance";
  const result = useQuery({ queryKey: ["sales-assistance", customer, vehicle, user.user_id], queryFn: async () =>
    (await api.get(url, { params: { customer_id: customer, vehicle_id: vehicle } })).data });
  const current = result.data?.current;
  const ownerId = user.role === "sales_executive" ? user.user_id : Number(owner);
  const sources = result.data?.sources.filter(s => s.owner_id === ownerId) || [];
  const selected = sources.find(item => source === item.kind + item.source_id);
  async function save() {
    setBusy(true);
    setError("");
    try {
      if (current) await api.post(`${url}/${current.id}/close`);
      else await api.post(url, { customer_id: Number(customer), vehicle_id: Number(vehicle), owner_id: ownerId,
        kind: selected?.kind || "Walk-in", source_id: selected?.source_id, note });
      await result.refetch();
    } catch (err) { setError(err.response?.data?.detail || "Could not save assistance."); }
    finally { setBusy(false); }
  }
  return (
    <Panel title="Sales assistance">
      {result.isPending && <LoadingSpinner inline message="Loading ownership…" />}
      {result.isError && <ErrorState message="Could not load assistance." onRetry={() => result.refetch()} />}
      {current ? (
        <div className="space-y-2 text-sm text-ink">
          <p>{current.owner} · {current.kind} · {current.note}</p>
          <p>Commission at pickup <span className="ae-tabular font-semibold">{formatCurrency(commission)}</span></p>
          {(user.role === "manager" || current.owner_id === user.user_id) &&
            <Button type="button" variant="outline" size="sm" loading={busy} onClick={save}>Close unconverted assistance</Button>}
        </div>
      ) : result.data && (
        <Disclosure summary="Assign an owner before payment">
          {user.role === "manager" && (
            <FormField label="Salesperson" required>
              <select className="input" value={owner} onChange={e => { setOwner(e.target.value); setSource("walk-in"); }}>
                <option value="">Choose salesperson</option>{result.data.owners.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </FormField>
          )}
          <FormField label="Qualifying assistance">
            <select className="input" value={source} onChange={e => setSource(e.target.value)}>
              <option value="walk-in">Record walk-in appointment</option>
              {sources.map(s => <option key={s.kind + s.source_id} value={s.kind + s.source_id}>{s.kind} · {s.label}</option>)}
            </select>
          </FormField>
          <FormField label="What did the salesperson help with?" required hint="At least three characters.">
            <input className="input" maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Walked the customer through finance options" />
          </FormField>
          <Button type="button" size="sm" loading={busy} disabled={!ownerId || note.trim().length < 3} onClick={save}>Save pre-payment ownership</Button>
        </Disclosure>
      )}
      {error && <Alert tone="error" className="mt-3">{error}</Alert>}
    </Panel>
  );
}
