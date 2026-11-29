import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Ban, KeyRound, Trash2 } from "lucide-react";
import { customersApi } from "../../api/customersApi";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useAuth } from "../../hooks/useAuth";
import { apiError } from "../../utils/apiError";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import BackButton from "../../components/common/BackButton";
import PageHeader from "../../components/common/PageHeader";
import FormField from "../../components/common/FormField";
import Panel from "../../components/common/Panel";
import ErrorState from "../../components/common/ErrorState";
import { Alert, Badge, Button, SlantButton } from "../../ui/kit";
import { loadErrorText } from "../../utils/listText";

/* Customer form (Phase 9b): same fields, rules, password set/reset, manager deactivate/delete with confirmation and
 * the same requests; kit fields with required marks and icon errors. */
export default function CustomerFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const { data: existing, isLoading, isError, refetch } = useQuery({
    queryKey: ["customer", id],
    queryFn: () => customersApi.get(id),
    enabled: isEdit,
  });

  const { register, handleSubmit, reset, getValues, formState: { errors, isSubmitting } } = useForm({ shouldUnregister: true });

  useEffect(() => {
    if (existing) reset(existing);
  }, [existing, reset]);

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit ? customersApi.update(id, { ...data, email: data.email || null }) : customersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      navigate("/customers");
    },
  });

  const removeMutation = useMutation({
    mutationFn: (action) => action === "delete" ? customersApi.remove(id) : customersApi.deactivate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["customer", id] });
      navigate("/customers");
    },
  });
  const passwordName = isEdit ? "new_password" : "password";
  const back = <BackButton fallback="/customers" label="Back to Customers" className="mb-2" />;

  if (isEdit && isLoading) return <LoadingSpinner message="Loading this customer…" rows={6} />;

  if (isEdit && isError) {
    return (
      <div className="max-w-3xl">
        <PageHeader back={back} eyebrow="Customers" title="Edit customer" />
        <ErrorState message={loadErrorText("this customer")} onRetry={() => refetch()} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <PageHeader back={back} eyebrow="Customers" title={isEdit ? "Edit customer" : "Add customer"}
        description={isEdit ? existing?.full_name : "Create a customer record. They can sign in to the storefront with this email and password."} />

      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6 rounded-ae border border-line bg-surface p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormField label="Full name" required error={errors.full_name?.message}>
            <input {...register("full_name", { required: "Name is required" })} placeholder="e.g. Ali Hassan" className="input" aria-invalid={Boolean(errors.full_name)} />
          </FormField>
          <FormField label="Phone" required error={errors.phone?.message}>
            <input {...register("phone", { required: "Phone is required" })} placeholder="e.g. +1-555-0101" className="input" aria-invalid={Boolean(errors.phone)} />
          </FormField>
          <FormField label="Email" required={!isEdit} error={errors.email?.message}>
            <input type="email" {...register("email", { required: !isEdit && "Email is required" })} placeholder="e.g. ali@email.com" className="input" aria-invalid={Boolean(errors.email)} />
          </FormField>
          <FormField label="ID type">
            <input {...register("id_type")} placeholder="e.g. Passport" className="input" />
          </FormField>
          <FormField label="ID number">
            <input {...register("id_number")} placeholder="e.g. AB123456" className="input" />
          </FormField>
        </div>
        <FormField label="Address">
          <input {...register("address")} placeholder="e.g. 123 Main St" className="input" />
        </FormField>
        <FormField label="Notes">
          <textarea {...register("notes")} rows={3} className="input resize-none" placeholder="e.g. Prefers calls after 5 PM" />
        </FormField>

        {isEdit && (
          <Button type="button" variant="ghost" size="sm" aria-expanded={showPasswordFields}
            onClick={() => setShowPasswordFields(!showPasswordFields)} icon={<KeyRound aria-hidden="true" className="h-4 w-4" />}>{showPasswordFields ? "Cancel password change" : "Set / reset password"}
          </Button>
        )}
        {(!isEdit || showPasswordFields) && (
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label={isEdit ? "Set new password" : "Password"} required error={errors[passwordName]?.message}
              hint="At least eight characters, including a letter and a number.">
              <input type="password" autoComplete="new-password" className="input" aria-invalid={Boolean(errors[passwordName])}
                {...register(passwordName, {
                  required: "Password is required",
                  validate: (password) =>
                    (password.length >= 8 && /[a-z]/i.test(password) && /[0-9]/.test(password))
                    || "Use at least eight characters, including a letter and a number.",
                })} />
            </FormField>
            <FormField label="Confirm password" required error={errors.confirm_password?.message}>
              <input type="password" autoComplete="new-password" className="input" aria-invalid={Boolean(errors.confirm_password)}
                {...register("confirm_password", {
                  validate: (value) => value === getValues(passwordName) || "Passwords do not match.",
                })} />
            </FormField>
          </div>
        )}

        {mutation.isError && <Alert tone="error">{apiError(mutation.error, "Could not save the customer.")}</Alert>}

        <div className="ae-modal-footer border-t border-line pt-5">
          <SlantButton type="button" variant="outline" arrow={false} onClick={() => navigate("/customers")}>Cancel</SlantButton>
          <SlantButton type="submit" loading={isSubmitting || mutation.isPending} loadingLabel="Saving…">{isEdit ? "Update customer" : "Add customer"}</SlantButton>
        </div>
      </form>

      {isEdit && role === "manager" && (
        <Panel title="Customer status" className="mt-6">
          <Badge tone={existing?.is_active ? "success" : "neutral"}>{existing?.is_active ? "Active" : "Inactive"}</Badge>
          <div className="mt-4 flex flex-wrap gap-3">
            {existing?.is_active && (
              <Button type="button" variant="outline" size="sm" disabled={removeMutation.isPending} onClick={() => setConfirmation("deactivate")} icon={<Ban aria-hidden="true" className="h-4 w-4" />}>Deactivate customer
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" disabled={removeMutation.isPending} onClick={() => setConfirmation("delete")}
              className="!border-danger !text-danger hover:!bg-danger hover:!text-white" icon={<Trash2 aria-hidden="true" className="h-4 w-4" />}>Delete customer
            </Button>
          </div>
          {removeMutation.isError && <Alert tone="error" className="mt-4">{apiError(removeMutation.error, "Could not change customer status.")}</Alert>}
        </Panel>
      )}
      <ConfirmDialog
        isOpen={confirmation !== null}
        title={confirmation === "delete" ? "Delete this customer?" : "Deactivate this customer?"}
        message={confirmation === "delete"
          ? "This permanently removes a customer without transaction or service history."
          : "The customer will lose storefront access and their records will be kept."}
        confirmLabel={confirmation === "delete" ? "Delete" : "Deactivate"}
        danger
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          removeMutation.mutate(confirmation);
          setConfirmation(null);
        }}
      />
    </div>
  );
}
