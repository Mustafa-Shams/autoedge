import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { serviceApi } from "../../api/serviceApi";
import { apiError } from "../../utils/apiError";
import { formatCurrency } from "../../utils/formatters";
import { loadErrorText, moneyInputValue } from "../../utils/listText";
import { Alert, Button, SlantButton } from "../../ui/kit";
import BackButton from "../../components/common/BackButton";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import FormField from "../../components/common/FormField";
import Panel from "../../components/common/Panel";

const STATUS_OPTIONS = ["Pending", "In Progress", "Completed", "Cancelled"];

/* Workshop job form (Phase 9c): same fields, rules, requests and parts; kit fields, required marks, two-decimal money
 * after leaving a cost field, kit panels. */
export default function ServiceFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: existing, isLoading: loadingExisting, isError: existingError, refetch } = useQuery({
    queryKey: ["service-job", id],
    queryFn: () => serviceApi.get(id),
    enabled: isEdit,
  });

  const { data: options, isLoading: loadingOptions, isError: optionsError } = useQuery({
    queryKey: ["service-form-options"],
    queryFn: serviceApi.formOptions,
  });
  const { vehicles = [], customers = [], technicians = [] } = options ?? {};

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { status: "Pending" },
  });

  // Fill the form only when the job AND its option lists are loaded: a select given a value before its options
  // exist falls back to the first option ("Unassigned"), and saving would then unassign the technician.
  useEffect(() => {
    if (existing && options)
      reset({
        ...existing,
        job_date: existing.job_date?.slice(0, 10),
      });
  }, [existing, options, reset]);

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit
        ? serviceApi.update(id, {
            ...data,
            job_date: data.job_date || null,
            technician_id: data.technician_id ? parseInt(data.technician_id) : null,
            estimated_cost: data.estimated_cost ? parseFloat(data.estimated_cost) : null,
            final_cost: data.final_cost ? parseFloat(data.final_cost) : null,
          })
        : serviceApi.create({
            ...data,
            job_date: data.job_date || null,
            vehicle_id: parseInt(data.vehicle_id),
            customer_id: parseInt(data.customer_id),
            technician_id: data.technician_id ? parseInt(data.technician_id) : null,
            estimated_cost: data.estimated_cost ? parseFloat(data.estimated_cost) : null,
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-jobs"] });
      navigate("/service");
    },
  });

  const back = <BackButton fallback="/service" label="Back to Workshop jobs" className="mb-2" />;
  const title = isEdit ? "Update service job" : "Create service job";
  if (isEdit && loadingExisting) return <LoadingSpinner message="Loading this job…" rows={6} />;
  if (isEdit && existingError) return (
    <div className="max-w-3xl">
      <PageHeader back={back} eyebrow="Service" title={title} />
      <ErrorState message={loadErrorText("this workshop job")} onRetry={() => refetch()} />
    </div>
  );
  const moneyBlur = (name) => ({ onBlur: (e) => setValue(name, moneyInputValue(e.target.value)) });

  return (
    <div className="max-w-3xl">
      <PageHeader back={back} eyebrow="Service" title={title}
        description={existing ? `${existing.vehicle_info} · ${existing.customer_name}` : "Book a job into the workshop."} />

      {optionsError && <Alert tone="error" className="mb-4">Could not load service job options.</Alert>}
      {loadingOptions ? <LoadingSpinner message="Loading vehicles, customers and technicians…" rows={6} /> : <>
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-6 rounded-ae border border-line bg-surface p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {!isEdit && (
            <>
              <FormField label="Vehicle" required error={errors.vehicle_id?.message}>
                <select {...register("vehicle_id", { required: "Vehicle is required" })} className="input" aria-invalid={Boolean(errors.vehicle_id)}>
                  <option value="">Choose a vehicle</option>
                  {vehicles.map((v) => <option key={v.vehicle_id} value={v.vehicle_id}>{v.year} {v.make} {v.model}</option>)}
                </select>
              </FormField>
              <FormField label="Customer" required error={errors.customer_id?.message}>
                <select {...register("customer_id", { required: "Customer is required" })} className="input" aria-invalid={Boolean(errors.customer_id)}>
                  <option value="">Choose a customer</option>
                  {customers.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.full_name}</option>)}
                </select>
              </FormField>
            </>
          )}
          <FormField label="Job type" required error={errors.job_type?.message}>
            <input {...register("job_type", { required: "Job type is required" })} placeholder="e.g. Oil change" className="input" aria-invalid={Boolean(errors.job_type)} />
          </FormField>
          <FormField label="Assign technician">
            <select {...register("technician_id")} className="input">
              <option value="">Unassigned</option>
              {technicians.map((t) => <option key={t.user_id} value={t.user_id}>{t.full_name}</option>)}
            </select>
          </FormField>
          <FormField label="Job date">
            <input type="date" {...register("job_date")} className="input" />
          </FormField>
          <FormField label="Status">
            <select {...register("status")} className="input">
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormField>
          <FormField label="Estimated cost (USD)">
            <input type="number" step="0.01" {...register("estimated_cost", moneyBlur("estimated_cost"))} placeholder="e.g. 500.00" className="input" />
          </FormField>
          {isEdit && (
            <FormField label="Final cost (USD)">
              <input type="number" step="0.01" {...register("final_cost", moneyBlur("final_cost"))} placeholder="e.g. 480.00" className="input" />
            </FormField>
          )}
        </div>

        <FormField label="Description">
          <textarea {...register("description")} rows={3} className="input resize-none" placeholder="e.g. Replace front brake pads and check the discs" />
        </FormField>

        {mutation.isError && <Alert tone="error">{apiError(mutation.error, "Could not save the service job.")}</Alert>}

        <div className="ae-modal-footer border-t border-line pt-5">
          <SlantButton type="button" variant="outline" arrow={false} onClick={() => navigate("/service")}>Cancel</SlantButton>
          <SlantButton type="submit" loading={isSubmitting || mutation.isPending} loadingLabel="Saving…" disabled={loadingOptions || optionsError}>
            {isEdit ? "Update job" : "Create job"}
          </SlantButton>
        </div>
      </form>
      {existing && <JobParts jobId={id} />}
      </>}
    </div>
  );
}

function JobParts({ jobId }) {
  const parts = useQuery({ queryKey: ["service-parts", jobId], queryFn: () => serviceApi.listParts(jobId) });
  const { register, handleSubmit, reset, setValue } = useForm({ defaultValues: { quantity: 1 } });
  const change = useMutation({
    mutationFn: ({ part, removeId }) => removeId ? serviceApi.deletePart(jobId, removeId) : serviceApi.addPart(jobId, part),
    onSuccess: (_, { part }) => { if (part) reset(); parts.refetch(); },
  });
  return (
    <Panel title="Parts used" className="mt-6">
      {parts.isPending && <LoadingSpinner inline message="Loading parts…" />}
      {parts.isError && <ErrorState message={loadErrorText("parts")} onRetry={() => parts.refetch()} />}
      {parts.data?.length === 0 && <p className="mb-3 text-sm text-ink-muted">No parts recorded yet.</p>}
      {parts.data?.length > 0 && (
        <ul className="mb-5 divide-y divide-line rounded-ae border border-line">
          {parts.data.map(p => (
            <li key={p.part_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="text-ink"><span className="ae-tabular">{p.quantity} ×</span> {p.part_name}</span>
              <span className="flex items-center gap-3">
                <span className="ae-tabular font-semibold text-ink">{formatCurrency(p.total_cost)}</span>
                <Button size="sm" variant="ghost" className="!px-2" disabled={change.isPending} onClick={() => change.mutate({ removeId: p.part_id })}
                  aria-label={`Remove ${p.part_name}`} icon={<Trash2 aria-hidden="true" className="h-4 w-4" />}>Remove</Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit(part => change.mutate({ part }))} className="grid items-end gap-4 sm:grid-cols-[1fr_8rem_10rem_auto]">
        <FormField label="Part name" required><input className="input" maxLength={100} required {...register("part_name")} placeholder="e.g. Brake pad set" /></FormField>
        <FormField label="Quantity" required><input className="input" type="number" required min="1" {...register("quantity", { valueAsNumber: true })} /></FormField>
        <FormField label="Unit cost (USD)" required>
          <input className="input" type="number" required min="0" step="0.01" placeholder="e.g. 45.00"
            {...register("unit_cost", { onBlur: (e) => setValue("unit_cost", moneyInputValue(e.target.value)) })} />
        </FormField>
        <Button type="submit" variant="outline" loading={change.isPending} icon={<Plus aria-hidden="true" className="h-4 w-4" />}>Add part</Button>
      </form>
      {change.isError && <Alert tone="error" className="mt-4">{apiError(change.error, "Could not update parts.")}</Alert>}
    </Panel>
  );
}
