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
import { Alert, Badge, Button, SlantButton, Toast } from "../../ui/kit";
import { loadErrorText } from "../../utils/listText";
import { formatDisplayDateTime } from "../../utils/displayDates";
import { hasModuleAccess } from "../../utils/staffAccess";

/* Customer form (Phase 9b): same fields and rules, manager deactivate/delete with confirmation and the same requests;
 * kit fields with required marks and icon errors.
 * F1: staff never type, see or set a customer password. A new customer gets an email with a link to set it; on an
 * existing customer staff can only email a reset link to the customer's own address (they never see the link). */
export default function CustomerFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role, user } = useAuth();
  const [confirmation, setConfirmation] = useState(null);
  const [toast, setToast] = useState(null);
  const canSendReset = hasModuleAccess(user, "customers", true);

  const { data: existing, isLoading, isError, refetch } = useQuery({
    queryKey: ["customer", id],
    queryFn: () => customersApi.get(id),
    enabled: isEdit,
  });

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ shouldUnregister: true });

  const passwordLink = useQuery({
    queryKey: ["customer-password-link", id],
    queryFn: () => customersApi.passwordLink(id),
    enabled: isEdit,
  });
  const resetLink = useMutation({
    mutationFn: () => customersApi.sendPasswordReset(id),
    // The API says whether an email really went out: "Skipped" means no email provider is configured.
    onSuccess: (data) => {
      const skipped = data?.email_status === "Skipped";
      setToast({ tone: skipped ? "warning" : "success",
        text: data?.message || (skipped ? "Email delivery is not configured, so no reset email was sent." : "Reset email queued") });
      queryClient.invalidateQueries({ queryKey: ["customer-password-link", id] });
    },
  });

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
        description={isEdit ? existing?.full_name : "Create a customer record. They get an email with a link to set their own storefront password (valid for 72 hours)."} />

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

        {isEdit && existing?.email && (
          <p className="text-sm text-ink-muted">Changing the email also changes the address the customer signs in with. Send a reset link afterwards if they cannot sign in.</p>
        )}

        {mutation.isError && <Alert tone="error">{apiError(mutation.error, "Could not save the customer.")}</Alert>}

        <div className="ae-modal-footer border-t border-line pt-5">
          <SlantButton type="button" variant="outline" arrow={false} onClick={() => navigate("/customers")}>Cancel</SlantButton>
          <SlantButton type="submit" loading={isSubmitting || mutation.isPending} loadingLabel="Saving…">{isEdit ? "Update customer" : "Add customer"}</SlantButton>
        </div>
      </form>

      {isEdit && (
        <Panel title="Storefront password" className="mt-6">
          <p className="text-sm text-ink">Staff never see or set customer passwords. The customer can choose a new one with a link sent to
            {existing?.email ? <> <span className="font-semibold">{existing.email}</span></> : " their account email"}.</p>
          <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
            {passwordLink.isPending ? "Checking the last reset email…"
              : passwordLink.isError ? "The last reset email could not load."
                : !passwordLink.data?.has_account ? "This customer has no storefront account yet. They can sign up on the website with their email address."
                  : passwordLink.data?.sent_at
                    ? <>Last {passwordLink.data.purpose === "setup" ? "set-password" : "reset"} email {passwordLink.data.email_status === "Sent" ? "sent" : "requested"} {formatDisplayDateTime(passwordLink.data.sent_at)}
                      {passwordLink.data.sent_by ? <> by {passwordLink.data.sent_by}</> : passwordLink.data.requested_by_customer ? " (requested by the customer)" : ""}.</>
                    : "No reset email has been sent."}
          </p>
          {canSendReset && passwordLink.data?.has_account && (
            <div className="mt-4">
              <Button type="button" variant="outline" size="sm" disabled={resetLink.isPending || !existing?.is_active}
                onClick={() => setConfirmation("reset")} icon={<KeyRound aria-hidden="true" className="h-4 w-4" />}>Send password reset link</Button>
            </div>
          )}
          {resetLink.isError && <Alert tone="error" className="mt-4">{apiError(resetLink.error, "Could not send the reset email.")}</Alert>}
        </Panel>
      )}

      {isEdit && existing?.card_last4 && (
        <Panel title="Demo card" className="mt-6">
          {/* Staff see the last 4 digits and the status only: never the full number or the CVV (docs/CARD_SYSTEM.md). */}
          <p className="flex flex-wrap items-center gap-3 text-sm text-ink">
            <span className="ae-tabular font-mono">AutoEdge Demo Bank card •••• {existing.card_last4}</span>
            <Badge tone={existing.card_status === "Frozen" ? "warning" : "success"}>{existing.card_status}</Badge>
          </p>
          <p className="mt-2 text-sm text-ink-muted">The customer pays with this card and its CVV, and can freeze it from their Bank page.</p>
        </Panel>
      )}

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
        isOpen={confirmation === "reset"}
        title="Send a password reset link?"
        message={`A one-time link to choose a new password will be emailed to ${existing?.email || "the customer's account email"}. It works for 60 minutes. Staff cannot see the link, and the current password keeps working until the customer uses it.`}
        confirmLabel="Send link"
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          resetLink.mutate();
          setConfirmation(null);
        }}
      />
      <ConfirmDialog
        isOpen={confirmation === "delete" || confirmation === "deactivate"}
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
      <Toast open={Boolean(toast)} tone={toast?.tone} onClose={() => setToast(null)}>{toast?.text}</Toast>
    </div>
  );
}
