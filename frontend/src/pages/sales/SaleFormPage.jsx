import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Bookmark, ArrowRightLeft } from "lucide-react";
import { salesApi } from "../../api/salesApi";
import SalesAssistance from "./SalesAssistance";
import { vehiclesApi } from "../../api/vehiclesApi";
import { customersApi } from "../../api/customersApi";
import { useAuth } from "../../hooks/useAuth";
import BackButton from "../../components/common/BackButton";
import PageHeader from "../../components/common/PageHeader";
import FormField from "../../components/common/FormField";
import Panel from "../../components/common/Panel";
import TotalsList from "../../components/common/TotalsList";
import { Alert, SlantButton } from "../../ui/kit";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { moneyInputValue } from "../../utils/listText";

const PAYMENT_TYPES = ["Cash", "Finance", "Lease"];
const STATUS_OPTIONS = ["Pending", "Completed", "Cancelled"];

/* Record sale (Phase 9b): same fields, credits, balance maths, assistance and request; kit fields, panels and the
 * storefront checkout totals block ending in a bold balance. */
export default function SaleFormPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedReservation, setSelectedReservation] = useState(null);
  const [selectedTradeIn, setSelectedTradeIn] = useState(null);

  const { data: vehiclePage } = useQuery({
    queryKey: ["vehicles", "for-sale"],
    queryFn: () => vehiclesApi.list({ limit: 200 }),
  });

  const vehicles = vehiclePage?.items ?? [];

  const { data: customers = [] } = useQuery({
    queryKey: ["customers-all"],
    queryFn: () => customersApi.list({ limit: 200 }),
  });

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      staff_id: user?.user_id,
      discount: 0,
      payment_type: "Cash",
      status: "Pending",
    },
  });

  const selectedCustomerId = watch("customer_id");
  const selectedVehicleId = watch("vehicle_id");
  const salePrice = parseFloat(watch("sale_price")) || 0;
  const discount = parseFloat(watch("discount")) || 0;

  // Fetch customer credits when customer is selected
  const { data: credits } = useQuery({
    queryKey: ["customer-credits", selectedCustomerId],
    queryFn: () => salesApi.getCustomerCredits(selectedCustomerId),
    enabled: !!selectedCustomerId,
  });

  // Calculate balance due
  const depositCredit = selectedReservation
    ? parseFloat(selectedReservation.deposit_amount) || 0
    : 0;
  const tradeInCredit = selectedTradeIn
    ? parseFloat(selectedTradeIn.offered_value) || 0
    : 0;
  const balanceDue = Math.max(0, salePrice - discount - depositCredit - tradeInCredit);
  const commissionPreview = ((salePrice - discount) * 0.025).toFixed(2);

  // Auto-fill vehicle when selecting a reservation
  useEffect(() => {
    if (selectedReservation) {
      setValue("vehicle_id", String(selectedReservation.vehicle_id));
      // Try to auto-fill price from the vehicle
      const vehicle = vehicles.find(v => v.vehicle_id === selectedReservation.vehicle_id);
      if (vehicle && !salePrice) {
        setValue("sale_price", vehicle.price);
      }
    }
  }, [selectedReservation, vehicles, setValue, salePrice]);

  const mutation = useMutation({
    mutationFn: (data) => salesApi.create({
      ...data,
      vehicle_id: parseInt(data.vehicle_id),
      customer_id: parseInt(data.customer_id),
      staff_id: user?.user_id,
      sale_price: parseFloat(data.sale_price),
      discount: parseFloat(data.discount) || 0,
      reservation_id: selectedReservation?.reservation_id || null,
      trade_in_id: selectedTradeIn?.trade_in_id || null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(["sales"]);
      queryClient.invalidateQueries(["commissions"]);
      navigate("/sales");
    },
  });

  const creditOption = (checked) => `flex cursor-pointer items-center gap-3 rounded-ae-sm border p-3 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus ${
    checked ? "border-ink bg-ink/[0.03]" : "border-line hover:border-ink/40"}`;
  const totals = [
    { label: "Sale price", amount: salePrice },
    ...(discount > 0 ? [{ label: "Discount", amount: discount, credit: true }] : []),
    ...(depositCredit > 0 ? [{ label: "Reservation deposit", amount: depositCredit, credit: true }] : []),
    ...(tradeInCredit > 0 ? [{ label: "Trade-in credit", amount: tradeInCredit, credit: true }] : []),
  ];

  return (
    <div className="max-w-3xl">
      <PageHeader back={<BackButton fallback="/sales" label="Back to Sales" className="mb-2" />}
        eyebrow="Sales" title="Record sale" description="Record a showroom sale. Credits from a reservation or an accepted trade-in reduce the balance due." />

      <form onSubmit={handleSubmit((d) => mutation.mutateAsync(d))} className="space-y-6">
        <Panel title="Sale">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField label="Customer" required error={errors.customer_id?.message}>
              <select {...register("customer_id", { required: "Choose a customer." })} className="input" aria-invalid={Boolean(errors.customer_id)}>
                <option value="">Choose a customer</option>
                {customers.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.full_name} — {c.phone}</option>)}
              </select>
            </FormField>
            <FormField label="Vehicle" required error={errors.vehicle_id?.message}>
              <select {...register("vehicle_id", { required: "Choose a vehicle." })} className="input" aria-invalid={Boolean(errors.vehicle_id)}>
                <option value="">Choose a vehicle</option>
                {vehicles.map((v) => (
                  <option key={v.vehicle_id} value={v.vehicle_id}>
                    {v.year} {v.make} {v.model} — {formatCurrency(v.price)}{v.stock_quantity === 0 ? " (Out of Stock)" : ""}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Sale price (USD)" required error={errors.sale_price?.message}>
              <input type="number" step="0.01" {...register("sale_price", { required: "Enter the sale price.", onBlur: (e) => setValue("sale_price", moneyInputValue(e.target.value)) })} placeholder="e.g. 28500.00" className="input" aria-invalid={Boolean(errors.sale_price)} />
            </FormField>
            <FormField label="Discount (USD)">
              <input type="number" step="0.01" {...register("discount", { onBlur: (e) => setValue("discount", moneyInputValue(e.target.value)) })} placeholder="e.g. 500.00" className="input" />
            </FormField>
            <FormField label="Payment type">
              <select {...register("payment_type")} className="input">
                {PAYMENT_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </FormField>
            <FormField label="Status">
              <select {...register("status")} className="input">
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
          </div>
        </Panel>

        {credits && (credits.active_reservations.length > 0 || credits.accepted_trade_ins.length > 0) && (
          <Panel title="Customer credits available">
            <div className="space-y-5">
              {credits.active_reservations.length > 0 && (
                <fieldset>
                  <legend className="ae-label mb-2 flex items-center gap-1.5 text-ink-muted"><Bookmark aria-hidden="true" className="h-3.5 w-3.5" />Active reservations</legend>
                  <div className="space-y-2">
                    {credits.active_reservations.map((res) => {
                      const checked = selectedReservation?.reservation_id === res.reservation_id;
                      return (
                        <label key={res.reservation_id} className={creditOption(checked)}>
                          <input type="radio" name="reservation" checked={checked} className="h-5 w-5 accent-accent"
                            onChange={() => setSelectedReservation(checked ? null : res)} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-ink">{res.vehicle_label}</span>
                            <span className="block text-xs text-ink-muted">
                              Deposit <span className="ae-tabular">{formatCurrency(res.deposit_amount)}</span> · {res.hold_days}-day hold
                              {res.expires_at && <> · Expires <span className="ae-tabular">{formatDate(res.expires_at)}</span></>}
                            </span>
                          </span>
                          <span className="ae-tabular text-sm font-semibold text-success">−{formatCurrency(res.deposit_amount)}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}
              {credits.accepted_trade_ins.length > 0 && (
                <fieldset>
                  <legend className="ae-label mb-2 flex items-center gap-1.5 text-ink-muted"><ArrowRightLeft aria-hidden="true" className="h-3.5 w-3.5" />Accepted trade-ins</legend>
                  <div className="space-y-2">
                    {credits.accepted_trade_ins.map((ti) => {
                      const checked = selectedTradeIn?.trade_in_id === ti.trade_in_id;
                      return (
                        <label key={ti.trade_in_id} className={creditOption(checked)}>
                          <input type="radio" name="tradeIn" checked={checked} className="h-5 w-5 accent-accent"
                            onChange={() => setSelectedTradeIn(checked ? null : ti)} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-ink">{ti.year} {ti.make} {ti.model}</span>
                            <span className="block text-xs text-ink-muted">Offered value <span className="ae-tabular">{formatCurrency(ti.offered_value)}</span></span>
                          </span>
                          <span className="ae-tabular text-sm font-semibold text-success">−{formatCurrency(ti.offered_value)}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}
            </div>
          </Panel>
        )}

        {salePrice > 0 && (
          <Panel title="Price summary">
            <TotalsList rows={totals} total={{ label: "Balance due at showroom", amount: balanceDue }} />
          </Panel>
        )}

        {selectedCustomerId && selectedVehicleId && user &&
          <SalesAssistance key={`${selectedCustomerId}-${selectedVehicleId}`} customer={selectedCustomerId}
            vehicle={selectedVehicleId} user={user} commission={commissionPreview} />}

        <Panel>
          <FormField label="Notes">
            <textarea {...register("notes")} rows={3} className="input resize-none" placeholder="e.g. Customer collects on Saturday morning" />
          </FormField>
        </Panel>

        {mutation.isError && <Alert tone="error">{mutation.error?.response?.data?.detail ?? "An error occurred."}</Alert>}

        <div className="ae-modal-footer border-t border-line pt-5">
          <SlantButton type="button" variant="outline" arrow={false} onClick={() => navigate("/sales")}>Cancel</SlantButton>
          <SlantButton type="submit" loading={isSubmitting || mutation.isPending} loadingLabel="Saving…">Record sale</SlantButton>
        </div>
      </form>
    </div>
  );
}
