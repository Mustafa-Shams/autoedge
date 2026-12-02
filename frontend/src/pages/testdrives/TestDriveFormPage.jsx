import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { testDrivesApi } from "../../api/testDrivesApi";
import { vehiclesApi } from "../../api/vehiclesApi";
import { customersApi } from "../../api/customersApi";
import BackButton from "../../components/common/BackButton";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import FormField from "../../components/common/FormField";
import ErrorState from "../../components/common/ErrorState";
import { loadErrorText } from "../../utils/listText";
import { Alert, SlantButton } from "../../ui/kit";
import { TIME_SLOTS, slotLabel } from "../../utils/testDriveSlots";

const STATUS_OPTIONS = ["Scheduled", "Completed", "Cancelled", "No-Show"];
const LEAD_OPTIONS = ["New", "Interested", "Hot", "Converted", "Lost"];

export default function TestDriveFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: existing, isLoading: loadingExisting, isError: existingError, refetch } = useQuery({
    queryKey: ["test-drive", id],
    queryFn: () => testDrivesApi.get(id),
    enabled: isEdit,
  });

  const { data: vehicles = [], isPending: vehiclesPending } = useQuery({
    queryKey: ["vehicles-available"],
    queryFn: () => vehiclesApi.available(),
  });

  const { data: customers = [], isPending: customersPending } = useQuery({
    queryKey: ["customers-all"],
    queryFn: () => customersApi.list({ limit: 200 }),
  });

  // Fetch sales executives to assign
  const { data: salesStaff = [], isPending: staffPending } = useQuery({
    queryKey: ["users-sales-executive"],
    queryFn: testDrivesApi.salesStaff,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { status: "Scheduled", lead_status: "New" },
  });

  // Fill the form only after its option lists have loaded, so every select shows the saved value.
  const listsReady = !vehiclesPending && !customersPending && !staffPending;
  useEffect(() => {
    if (existing && listsReady)
      reset({
        ...existing,
        scheduled_date: existing.scheduled_date?.slice(0, 10),
        scheduled_time: existing.scheduled_time?.slice(0, 5) ?? "",
      });
  }, [existing, listsReady, reset]);

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit
        ? testDrivesApi.update(id, data)
        : testDrivesApi.create({
            ...data,
            customer_id: parseInt(data.customer_id),
            vehicle_id: parseInt(data.vehicle_id),
            assigned_to: data.assigned_to ? parseInt(data.assigned_to) : null,
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["test-drives"] });
      navigate("/test-drives");
    },
  });

  if ((isEdit && loadingExisting) || (isEdit && !listsReady && !existingError)) return <LoadingSpinner message="Loading this test drive…" rows={6} />;
  if (isEdit && existingError) return (
    <div className="max-w-3xl">
      <PageHeader back={<BackButton fallback="/test-drives" label="Back to Test drives" className="mb-2" />} eyebrow="Sales" title="Update test drive" />
      <ErrorState message={loadErrorText("this test drive")} onRetry={() => refetch()} />
    </div>
  );

  return (
    <div className="max-w-3xl">
      <PageHeader back={<BackButton fallback="/test-drives" label="Back to Test drives" className="mb-2" />}
        eyebrow="Sales" title={isEdit ? "Update test drive" : "Book test drive"}
        description={isEdit ? "Change the date, time, assignment or lead status." : "Book a showroom test drive for a customer."} />

      <form
        onSubmit={handleSubmit(({ scheduled_time, ...d }) =>
          mutation.mutateAsync({
            ...d,
            // A time is only sent when one is chosen (staff move a drive to another slot; it is never cleared).
            ...(isEdit && scheduled_time ? { scheduled_time } : {}),
            customer_id: parseInt(d.customer_id),
            vehicle_id: parseInt(d.vehicle_id),
            assigned_to: d.assigned_to ? parseInt(d.assigned_to) : null,
          })
        )}
        className="space-y-6 rounded-ae border border-line bg-surface p-5 sm:p-6"
      >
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
              {vehicles.map((v) => <option key={v.vehicle_id} value={v.vehicle_id}>{v.year} {v.make} {v.model}</option>)}
            </select>
          </FormField>

          <FormField label="Scheduled date" required error={errors.scheduled_date?.message}>
            <input type="date" {...register("scheduled_date", { required: "Choose a date." })} className="input" aria-invalid={Boolean(errors.scheduled_date)} />
          </FormField>

          {isEdit && (
            <FormField label="Time (Karachi time)" hint="Changing the time notifies the customer.">
              <select {...register("scheduled_time")} className="input">
                {!existing?.scheduled_time && <option value="">Not set</option>}
                {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slotLabel(slot)}</option>)}
              </select>
            </FormField>
          )}

          <FormField label="Assign to (sales executive)">
            <select {...register("assigned_to")} className="input">
              <option value="">Unassigned</option>
              {salesStaff.map((u) => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
            </select>
          </FormField>

          <FormField label="Status">
            <select {...register("status")} className="input">
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormField>

          <FormField label="Lead status">
            <select {...register("lead_status")} className="input">
              {LEAD_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormField>
        </div>

        <FormField label="Notes">
          <textarea {...register("notes")} rows={3} className="input resize-none" placeholder="e.g. Customer wants to try the motorway route" />
        </FormField>

        {mutation.isError && <Alert tone="error">{mutation.error?.response?.data?.detail ?? "An error occurred."}</Alert>}

        <div className="ae-modal-footer border-t border-line pt-5">
          <SlantButton type="button" variant="outline" arrow={false} onClick={() => navigate("/test-drives")}>Cancel</SlantButton>
          <SlantButton type="submit" loading={isSubmitting || mutation.isPending} loadingLabel="Saving…">
            {isEdit ? "Update" : "Book test drive"}
          </SlantButton>
        </div>
      </form>
    </div>
  );
}
