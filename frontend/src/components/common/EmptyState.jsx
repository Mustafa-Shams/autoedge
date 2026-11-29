import { EmptyState as KitEmptyState } from "../../ui/kit";

/* EmptyState (staff) — Phase 9a: the kit EmptyState with the same props as before (title, message) plus an
 * optional action. */
export default function EmptyState({ title = "No data", message = "Nothing to show here yet.", action, compact = false }) {
  return <KitEmptyState title={title} description={message} action={action} compact={compact} />;
}
