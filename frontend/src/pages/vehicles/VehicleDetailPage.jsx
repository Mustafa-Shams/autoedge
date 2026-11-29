import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit, Trash2 } from "lucide-react";
import { useState } from "react";
import { vehiclesApi } from "../../api/vehiclesApi";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { useAuth } from "../../hooks/useAuth";
import BackButton from "../../components/common/BackButton";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import { Alert, SlantButton } from "../../ui/kit";
import { formatCurrency, formatDate } from "../../utils/formatters";

export default function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [showDelete, setShowDelete] = useState(false);

  const { data: vehicle, isLoading, isError, refetch } = useQuery({
    queryKey: ["vehicle", id],
    queryFn: () => vehiclesApi.get(id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => vehiclesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["vehicles"]);
      navigate("/vehicles");
    },
  });

  if (isLoading) return <LoadingSpinner message="Loading vehicle…" />;
  if (isError && !vehicle) {
    return (
      <div className="space-y-4">
        <BackButton fallback="/vehicles" label="Back to Vehicles" />
        <ErrorState message="This vehicle could not load." onRetry={() => refetch()} />
      </div>
    );
  }
  if (!vehicle) return <EmptyState title="Vehicle not found" message="It may have been deleted." />;

  const canEdit = ["manager", "sales_executive"].includes(role);
  const canDelete = role === "manager";

  const fields = [
    { label: "Make", value: vehicle.make },
    { label: "Model", value: vehicle.model },
    { label: "Year", value: vehicle.year },
    { label: "Colour", value: vehicle.color ?? "—" },
    { label: "Fuel Type", value: vehicle.fuel_type ?? "—" },
    { label: "Transmission", value: vehicle.transmission ?? "—" },
    { label: "Body Type", value: vehicle.body_type ?? "—" },
    { label: "Condition", value: vehicle.condition_type },
    { label: "Mileage", value: `${vehicle.mileage_km?.toLocaleString()} km` },
    { label: "VIN Number", value: vehicle.vin_number ?? "—" },
    { label: "Price", value: formatCurrency(vehicle.price) },
    { label: "Date Added", value: formatDate(vehicle.date_added) },
  ];

  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const deleteError = deleteMutation.isError
    ? (deleteMutation.error?.response?.data?.detail && typeof deleteMutation.error.response.data.detail === "string"
      ? deleteMutation.error.response.data.detail : "The vehicle could not be deleted.")
    : "";

  return (
    <>
      <div className="max-w-4xl space-y-6">
        <PageHeader back={<BackButton fallback="/vehicles" label="Back to Vehicles" className="mb-2" />}
          eyebrow={[vehicle.color, vehicle.condition_type].filter(Boolean).join(" · ")} title={name}
          actions={(canEdit || canDelete) && (
            <>
              {canEdit && <SlantButton onClick={() => navigate(`/vehicles/${id}/edit`)}><Edit aria-hidden="true" className="h-4 w-4" />Edit</SlantButton>}
              {canDelete && (
                <SlantButton variant="outline" arrow={false} onClick={() => { deleteMutation.reset(); setShowDelete(true); }}>
                  <Trash2 aria-hidden="true" className="h-4 w-4" />Delete
                </SlantButton>
              )}
            </>
          )} />

        {deleteError && <Alert tone="error">{deleteError}</Alert>}

        {/* Summary */}
        <section aria-label="Summary" className="flex flex-wrap items-end justify-between gap-4 rounded-ae border border-line bg-surface p-6">
          <div>
            <p className="ae-label text-ink-muted">Price</p>
            <p className="ae-tabular mt-1 text-3xl font-semibold text-ink">{formatCurrency(vehicle.price)}</p>
          </div>
          <StatusBadge status={vehicle.status} />
        </section>

        {/* Details */}
        <section aria-labelledby="details-title" className="rounded-ae border border-line bg-surface p-6">
          <h2 id="details-title" className="ae-display mb-4 text-xl uppercase text-ink">Vehicle details</h2>
          <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {fields.map(({ label, value }) => (
              <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-sm">
                <dt className="text-ink-muted">{label}</dt>
                <dd className="text-right font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          {vehicle.notes && (
            <div className="mt-5">
              <p className="ae-label text-ink-muted">Notes</p>
              <p className="mt-1 whitespace-pre-line text-sm text-ink">{vehicle.notes}</p>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        isOpen={showDelete}
        title="Delete Vehicle"
        message={`Are you sure you want to delete the ${vehicle.year} ${vehicle.make} ${vehicle.model}? This action cannot be undone.`}
        onConfirm={() => deleteMutation.mutate(undefined, { onSettled: () => setShowDelete(false) })}
        onCancel={() => setShowDelete(false)}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
        danger
      />
    </>
  );
}
