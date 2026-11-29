import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { staffApi } from "../../api/staffApi";
import BackButton from "../../components/common/BackButton";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import Panel from "../../components/common/Panel";
import { apiError } from "../../utils/apiError";
import { loadErrorText } from "../../utils/listText";
import { useAuth } from "../../hooks/useAuth";
import { ACCESS_LABELS, MODULE_LABELS, STAFF_ROLES, roleAccess } from "../../utils/staffAccess";
import { Alert, SlantButton } from "../../ui/kit";
import { StaffField, StaffPasswordFields } from "./StaffFields";
import { focusFirstError, validateStaffForm } from "../../utils/staffValidation";

const defaults = {
  full_name: "", email: "", phone: "", role: "sales_executive", is_active: true,
  handles_enquiries: false, module_access: {}, password: "", confirm_password: "",
};

/* Staff form (Phase 9c): same fields, rules, messages, deactivation confirmation and request; kit fields and panels. */
export default function StaffFormPage() {
  const { id } = useParams();
  const query = useQuery({ queryKey: ["staff-user", id], queryFn: () => staffApi.get(id), enabled: Boolean(id) });
  if (id && query.isLoading) return <LoadingSpinner message="Loading this staff member…" rows={6} />;
  if (id && query.isError) {
    return (
      <div className="max-w-3xl">
        <PageHeader back={<BackButton fallback={"/staff/" + id} label="Back to staff member" className="mb-2" />} eyebrow="Administration" title="Edit staff member" />
        <ErrorState message={loadErrorText("this staff member")} onRetry={() => query.refetch()} />
      </div>
    );
  }
  return <StaffForm key={id ?? "new"} id={id} existing={query.data} />;
}

function StaffForm({ id, existing }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [form, setForm] = useState({ ...defaults, ...existing });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const ownAccount = existing?.user_id === user?.user_id;
  const fallback = id ? "/staff/" + id : "/staff";

  const mutation = useMutation({
    mutationFn: (data) => id ? staffApi.update(id, data) : staffApi.create(data),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["staff-users"] });
      queryClient.invalidateQueries({ queryKey: ["staff-user", id] });
      queryClient.invalidateQueries({ queryKey: ["technician-profiles"] });
      navigate("/staff/" + saved.user_id, { replace: true });
    },
    onError: (err) => setError(apiError(err, "Could not save staff account.")),
  });

  function setField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function save() {
    const { full_name, email, phone, role, is_active, handles_enquiries, module_access, password, confirm_password } = form;
    const changes = { full_name: full_name.trim(), phone: (phone ?? "").trim() || null, role, is_active, handles_enquiries, module_access };
    mutation.mutate(id ? changes : { ...changes, email, password, confirm_password });
  }

  function submit(event) {
    event.preventDefault();
    setError("");
    // Inline validation instead of the browser bubble (the form is noValidate); same rules as before.
    const errors = validateStaffForm(form, { isNew: !id });
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      focusFirstError(formRef.current, errors);
    } else if (existing?.is_active && !form.is_active) {
      setConfirmDeactivate(true);
    } else {
      save();
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader back={<BackButton fallback={fallback} label={id ? "Back to staff member" : "Back to Staff"} className="mb-2" />}
        eyebrow="Administration" title={id ? "Edit staff member" : "Add staff member"}
        description={id ? existing?.full_name : "Create a staff account with a role and module access."} />
      <form ref={formRef} noValidate className="space-y-6" onSubmit={submit}>
        <Panel title="Account">
          <div className="grid gap-5 sm:grid-cols-2">
            <StaffField label="Full name" required error={fieldErrors.full_name}>
              <input className="input" name="full_name" required maxLength={100} value={form.full_name} placeholder="e.g. Sarah Khan" aria-invalid={Boolean(fieldErrors.full_name)}
                onChange={(event) => setField("full_name", event.target.value)} />
            </StaffField>
            <StaffField label="Email" required={!id} hint={id ? "The sign-in email cannot be changed." : undefined} error={fieldErrors.email}>
              <input className="input read-only:bg-ink/[0.04]" name="email" type="email" required maxLength={150} readOnly={Boolean(id)} placeholder="e.g. sarah@autoedge.com"
                aria-invalid={Boolean(fieldErrors.email)}
                value={form.email} onChange={(event) => setField("email", event.target.value)} />
            </StaffField>
            <StaffField label="Phone">
              <input className="input" type="tel" maxLength={20} value={form.phone ?? ""} placeholder="e.g. +1-555-0101" onChange={(event) => setField("phone", event.target.value)} />
            </StaffField>
            <StaffField label="Job role and access preset" hint={ownAccount ? "You cannot change your own role." : undefined}>
              <select className="input disabled:cursor-not-allowed disabled:opacity-60" value={form.role} disabled={ownAccount} onChange={(event) => {
                setForm({ ...form, role: event.target.value, module_access: {} });
              }}>
                {Object.entries(STAFF_ROLES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
              </select>
            </StaffField>
            <StaffField label="Status">
              <select className="input disabled:cursor-not-allowed disabled:opacity-60" value={form.is_active ? "active" : "inactive"} disabled={ownAccount}
                onChange={(event) => setField("is_active", event.target.value === "active")}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </StaffField>
            <StaffField label="Handles enquiries">
              <select className="input disabled:cursor-not-allowed disabled:opacity-60" value={form.role === "manager" || form.handles_enquiries ? "yes" : "no"}
                disabled={["manager", "technician"].includes(form.role)} onChange={(event) => setField("handles_enquiries", event.target.value === "yes")}>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </StaffField>
          </div>
          {!id && (
            <div className="mt-5 border-t border-line pt-5">
              <StaffPasswordFields value={form.password} confirm={form.confirm_password} errors={fieldErrors} onChange={(password, confirm_password) => {
                setForm({ ...form, password, confirm_password });
                setFieldErrors((previous) => ({ ...previous, password: undefined, confirm_password: undefined }));
              }} />
            </div>
          )}
        </Panel>
        <Panel title="Module access">
          <fieldset>
            <legend className="sr-only">Module access</legend>
            <p className="mb-4 text-sm text-ink-muted">
              {form.role === "manager" ? "Managers always have full access to every module." : "Greyed modules are not available for this role."}
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              {Object.entries(MODULE_LABELS).map(([module, label]) => {
                const maximum = roleAccess(form.role, module);
                const levels = form.role === "manager" ? ["full"] : (
                  ["none", "view", "full"].slice(0, ["none", "view", "full"].indexOf(maximum) + 1)
                );
                const selected = form.module_access[module] ?? maximum;
                return (
                  <StaffField key={module} label={label}>
                    <select className="input disabled:cursor-not-allowed disabled:opacity-60" value={levels.includes(selected) ? selected : maximum}
                      disabled={levels.length === 1}
                      onChange={(event) => setField("module_access", { ...form.module_access, [module]: event.target.value })}>
                      {levels.map((level) => <option key={level} value={level}>{ACCESS_LABELS[level]}</option>)}
                    </select>
                  </StaffField>
                );
              })}
            </div>
          </fieldset>
        </Panel>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="ae-modal-footer border-t border-line pt-5">
          <SlantButton as={Link} to={fallback} variant="outline" arrow={false}>Cancel</SlantButton>
          <SlantButton type="submit" loading={mutation.isPending} loadingLabel="Saving…">Save staff account</SlantButton>
        </div>
      </form>
      <ConfirmDialog isOpen={confirmDeactivate} title="Deactivate staff account?"
        message="This staff member will lose access to the portal and their records will be kept."
        danger confirmLabel="Deactivate" onCancel={() => setConfirmDeactivate(false)}
        onConfirm={() => { setConfirmDeactivate(false); save(); }} />
    </div>
  );
}
