import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Edit, KeyRound, Trash2 } from "lucide-react";
import { staffApi } from "../../api/staffApi";
import BackButton from "../../components/common/BackButton";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import Panel from "../../components/common/Panel";
import DetailList from "../../components/common/DetailList";
import StatusBadge from "../../components/common/StatusBadge";
import { useAuth } from "../../hooks/useAuth";
import { apiError } from "../../utils/apiError";
import { formatDateTime } from "../../utils/formatters";
import { loadErrorText } from "../../utils/listText";
import { ACCESS_LABELS, MODULE_LABELS, STAFF_ROLES } from "../../utils/staffAccess";
import { Alert, Button, SlantButton } from "../../ui/kit";
import { StaffPasswordFields } from "./StaffFields";
import { focusFirstError, passwordErrors } from "../../utils/staffValidation";

/* Staff detail (Phase 9c): same data, password reset, deactivate/delete with the existing confirmation; dates via
 * the shared helper (API times are UTC); kit panels and buttons (destructive actions in red). */
export default function StaffDetailPage() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useQuery({ queryKey: ["staff-user", id], queryFn: () => staffApi.get(id) });
  const activity = useQuery({ queryKey: ["staff-activity", id], queryFn: () => staffApi.activity(id) });
  const [confirmation, setConfirmation] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [issuedPassword, setIssuedPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});

  const statusChange = useMutation({
    mutationFn: (action) => action === "delete" ? staffApi.remove(id) : staffApi.deactivate(id),
    onSuccess: (_, action) => {
      queryClient.invalidateQueries({ queryKey: ["staff-users"] });
      queryClient.invalidateQueries({ queryKey: ["technician-profiles"] });
      if (action === "delete") navigate("/staff", { replace: true });
      else queryClient.invalidateQueries({ queryKey: ["staff-user", id] });
    },
  });

  const reset = useMutation({
    mutationFn: (body) => staffApi.resetPassword(id, body),
    onSuccess: (_, body) => {
      setIssuedPassword(body.password);
      setResetting(false);
      setPassword("");
      setConfirm("");
    },
    onError: (err) => setPasswordError(apiError(err, "Could not reset password.")),
  });

  function submitPassword(event) {
    event.preventDefault();
    setPasswordError("");
    const errors = passwordErrors(password, confirm);
    setPasswordFieldErrors(errors);
    if (Object.keys(errors).length) {
      focusFirstError(event.currentTarget, errors);
      return;
    }
    reset.mutate({ password, confirm_password: confirm });
  }

  const back = <BackButton fallback="/staff" label="Back to Staff" className="mb-2" />;
  if (user.isLoading) return <LoadingSpinner message="Loading this staff member…" rows={6} />;
  if (user.isError) return (
    <div className="max-w-4xl">
      <PageHeader back={back} eyebrow="Administration" title={`Staff member #${id}`} />
      <ErrorState message={loadErrorText("this staff member")} onRetry={() => user.refetch()} />
    </div>
  );
  const member = user.data;
  const ownAccount = member.user_id === me?.user_id;

  return (
    <div className="max-w-4xl">
      <PageHeader back={back} eyebrow={STAFF_ROLES[member.role]} title={member.full_name}
        actions={<SlantButton as={Link} to={"/staff/" + id + "/edit"}><Edit aria-hidden="true" className="h-4 w-4" />Edit staff member</SlantButton>} />

      <div className="space-y-6">
        <Panel title="Account">
          <div className="mb-3"><StatusBadge status={member.is_active ? "Active" : "Inactive"} /></div>
          <DetailList items={[
            { label: "Email", value: member.email }, { label: "Phone", value: member.phone },
            { label: "Role", value: STAFF_ROLES[member.role] },
            { label: "Handles enquiries", value: member.role === "manager" || member.handles_enquiries ? "Yes" : "No" },
            { label: "Created", value: member.created_at ? formatDateTime(member.created_at) : null, tabular: true },
            { label: "Last login", value: member.last_login_at ? formatDateTime(member.last_login_at) : null, tabular: true },
          ]} />
        </Panel>

        <Panel title="Module access">
          <DetailList items={Object.entries(MODULE_LABELS).map(([key, label]) => ({ label, value: ACCESS_LABELS[member.access[key]] }))} />
        </Panel>

        <Panel title="Recent assignments">
          {activity.isLoading && <LoadingSpinner inline message="Loading activity…" />}
          {activity.isError && <ErrorState message={loadErrorText("activity")} onRetry={() => activity.refetch()} />}
          {activity.data && (
            <div className="grid gap-6 sm:grid-cols-2">
              <section aria-label="Assigned enquiries">
                <p className="ae-label mb-2 text-ink-muted">Assigned enquiries</p>
                {activity.data.enquiries.length === 0 ? <p className="text-sm text-ink-muted">No assigned enquiries.</p> : (
                  <ul className="space-y-2 text-sm text-ink">
                    {activity.data.enquiries.map((entry) => (
                      <li key={entry.enquiry_id} className="flex flex-wrap items-center gap-2">
                        <Link className="ae-link font-semibold" to={"/enquiries/" + entry.enquiry_id}>{entry.subject}</Link>
                        <StatusBadge status={entry.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section aria-label="Assigned service jobs">
                <p className="ae-label mb-2 text-ink-muted">Assigned service jobs</p>
                {activity.data.jobs.length === 0 ? <p className="text-sm text-ink-muted">No assigned service jobs.</p> : (
                  <ul className="space-y-2 text-sm text-ink">
                    {activity.data.jobs.map((job) => (
                      <li key={job.job_id} className="flex flex-wrap items-center gap-2">
                        <Link className="ae-link font-semibold" to={"/service/" + job.job_id + "/edit"}>{job.job_type}</Link>
                        <StatusBadge status={job.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
          {member.role === "technician" && <p className="mt-4"><Link className="ae-link text-sm font-semibold" to={"/staff/technicians/" + id}>Open technician profile</Link></p>}
        </Panel>

        <Panel title="Account actions">
          <div className="flex flex-wrap gap-3">
            {!resetting && !issuedPassword && (
              <Button type="button" variant="outline" size="sm" onClick={() => setResetting(true)} icon={<KeyRound aria-hidden="true" className="h-4 w-4" />}>Reset password</Button>
            )}
            {!ownAccount && (
              <Button type="button" variant="outline" size="sm" disabled={statusChange.isPending}
                className="!border-danger !text-danger hover:!bg-danger hover:!text-white"
                onClick={() => setConfirmation(member.is_active ? "deactivate" : "delete")}
                icon={member.is_active ? <Ban aria-hidden="true" className="h-4 w-4" /> : <Trash2 aria-hidden="true" className="h-4 w-4" />}>
                {member.is_active ? "Deactivate" : "Permanently delete"}
              </Button>
            )}
          </div>
          {statusChange.isError && <Alert tone="error" className="mt-4">{apiError(statusChange.error, "Could not update status.")}</Alert>}
          {resetting && (
            <form noValidate className="mt-5 space-y-4 border-t border-line pt-5" onSubmit={submitPassword}>
              <StaffPasswordFields temporary value={password} confirm={confirm} errors={passwordFieldErrors}
                onChange={(value, confirmationValue) => { setPassword(value); setConfirm(confirmationValue); setPasswordFieldErrors({}); }} />
              {passwordError && <Alert tone="error">{passwordError}</Alert>}
              <div className="ae-modal-footer">
                <SlantButton type="button" variant="outline" arrow={false}
                  onClick={() => { setResetting(false); setPassword(""); setConfirm(""); setPasswordError(""); }}>Cancel</SlantButton>
                <SlantButton type="submit" loading={reset.isPending} loadingLabel="Saving…">Set temporary password</SlantButton>
              </div>
            </form>
          )}
          {issuedPassword && (
            <div className="mt-5 space-y-3 rounded-ae-sm border border-line bg-ink/[0.02] p-4 text-sm text-ink">
              <p>Share this temporary password with the staff member. They must change it at their next sign-in.</p>
              <code className="block select-all break-all rounded-ae-sm bg-surface p-2 font-mono text-base">{issuedPassword}</code>
              <Button type="button" variant="outline" size="sm" onClick={() => { setIssuedPassword(""); reset.reset(); }}>Done</Button>
            </div>
          )}
        </Panel>
      </div>

      <ConfirmDialog isOpen={confirmation !== null}
        title={confirmation === "delete" ? "Permanently delete this account?" : "Deactivate this staff member?"}
        message={confirmation === "delete"
          ? "This removes an inactive account if it has no linked records."
          : "This ends portal access immediately and retains their records."}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => { statusChange.mutate(confirmation); setConfirmation(null); }}
        danger confirmLabel={confirmation === "delete" ? "Delete" : "Deactivate"} />
    </div>
  );
}
