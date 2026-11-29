import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ChevronRight, User } from "lucide-react";
import api from "../../api/axiosInstance";
import { useAuth } from "../../hooks/useAuth";
import { Badge } from "../../ui/kit";
import PageHeader from "../../components/common/PageHeader";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { taskArea } from "../../utils/countdowns";
import { formatBareDatesInText, loadErrorText } from "../../utils/listText";

/* Today (Phase 9b): the same queue, filter by ?deal= and links; kit cards with an area badge and the owner. */
export default function TodayPage() {
  const { user } = useAuth();
  const queue = useQuery({ queryKey: ["today", user?.user_id], queryFn: async () => (await api.get("/api/v1/today")).data });
  const [params] = useSearchParams();
  const deal = params.get("deal");
  const tasks = (queue.data?.tasks || []).filter(task => !deal || String(task.deal_id) === deal);

  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow={deal ? "Deal work" : "Your work"} title={deal ? `Deal #${deal} · assigned work` : "Today"}
        description={deal ? "Tasks on this deal that are assigned to you." : "Actions due for your role, oldest first."}
        back={deal ? <Link className="ae-link mb-2 inline-block text-sm font-semibold" to="/today">Back to Today</Link> : undefined} />

      {queue.isPending ? <LoadingSpinner message="Loading your work…" rows={4} />
        : queue.isError ? <ErrorState message={loadErrorText("your work")} onRetry={() => queue.refetch()} />
          : tasks.length === 0 ? <EmptyState title="Nothing due" message="No actions are due for your role today." />
            : (
              <ul className="space-y-3" aria-label="Tasks">
                {tasks.map((task, index) => {
                  const needsManager = !task.owner_id;
                  return (
                    <li key={task.path + index} className="rounded-ae border border-line bg-surface transition-colors hover:border-ink/30">
                      <Link to={task.path} className="group flex items-start justify-between gap-4 p-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:p-5">
                        <span className="min-w-0">
                          <span className="mb-2 flex flex-wrap gap-2">
                            <Badge tone="neutral" icon={false}>{taskArea(task.path)}</Badge>
                            {needsManager && <Badge tone="warning" icon={false}><AlertTriangle aria-hidden="true" className="h-3 w-3" />Needs an owner</Badge>}
                          </span>
                          <span className="block font-semibold text-ink group-hover:text-accent">{task.action}</span>
                          <span className="mt-1 block break-words text-sm text-ink-muted">{formatBareDatesInText(task.detail)}</span>
                          <span className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted">
                            <User aria-hidden="true" className="h-4 w-4" /><span className="sr-only">Owner: </span>{task.owner}
                          </span>
                        </span>
                        <span aria-hidden="true" className="mt-1 inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-ink-muted group-hover:text-accent">
                          Open<ChevronRight className="h-4 w-4" />
                        </span>
                      </Link>
                      {task.deal_id && !deal && (
                        <div className="border-t border-line px-4 py-2.5 sm:px-5">
                          <Link className="ae-link text-sm font-semibold" to={task.deal_path}>Deal #{task.deal_id}</Link>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
    </div>
  );
}
