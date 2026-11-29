import { Lock } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { roleLabel } from "../../components/layout/navigation";
import PageHeader from "../../components/common/PageHeader";
import Panel from "../../components/common/Panel";

/* Access unavailable (Phase 9c): shown when an account has no staff modules (same route and rule as before).
 * Modules a role cannot use still redirect to that role's home page. */
export default function AccessUnavailablePage() {
  const { user } = useAuth();
  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow="Account" title="No access yet" description={user?.full_name ? `Signed in as ${user.full_name}${user.role ? ` · ${roleLabel(user.role)}` : ""}` : undefined} />
      <Panel>
        <div className="flex items-start gap-3">
          <Lock aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-ink-muted" />
          <div className="space-y-2 text-sm text-ink">
            <p className="text-base font-semibold">No staff modules are available for your account.</p>
            <p className="text-ink-muted">Ask a manager to give your account access to a module. You can sign out with Logout at the top of the page.</p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
