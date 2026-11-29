/*
 * StatusBadge (staff) — Phase 9a: kit Badge with an icon plus the status text for every status (never colour
 * alone). Same prop and the same status names as before; unknown statuses are neutral with an info icon.
 */
import { CheckCircle2, Clock, Info, XCircle, Ban, Star, Eye, EyeOff, AlertTriangle, MessageCircle, Package, Send, Search, HandCoins, SkipForward, Inbox, CalendarCheck } from "lucide-react";
import { Badge } from "../../ui/kit";

const T = {
  good: { tone: "success", icon: CheckCircle2 },
  wait: { tone: "warning", icon: Clock },
  info: { tone: "info", icon: Info },
  bad: { tone: "danger", icon: XCircle },
  stop: { tone: "neutral", icon: Ban },
  star: { tone: "accent", icon: Star },
  seen: { tone: "info", icon: Eye },
};

const STATUS = {
  // Vehicles
  Available: T.good, Reserved: T.wait, Sold: T.star,
  // General
  Pending: T.wait, Completed: T.good, Cancelled: T.bad, "In Progress": T.info,
  // Test drives
  Scheduled: T.info, "No-Show": T.bad, Requested: T.wait, Confirmed: T.info, Declined: T.bad,
  // Leads
  New: T.info, Interested: T.seen, Hot: T.wait, Converted: T.good, Lost: T.stop,
  // Commissions
  Approved: T.info, Paid: T.good,
  // Reservations (Phase 9b)
  Active: { tone: "info", icon: Clock }, Converted: T.good, Expired: { tone: "warning", icon: AlertTriangle },
  // Enquiries (Phase 9b)
  Open: { tone: "info", icon: MessageCircle }, Answered: T.good, Closed: T.stop,
  // Pickups (Phase 9b)
  "Awaiting pickup": { tone: "warning", icon: Package }, "Awaiting payment verification": T.wait, Collected: T.good,
  // Trade-ins (Phase 9c)
  Submitted: { tone: "info", icon: Inbox }, "Under Review": { tone: "warning", icon: Search }, "Offer Made": { tone: "accent", icon: HandCoins },
  Accepted: T.good,
  // Service bookings (Phase 9c)
  Booked: { tone: "warning", icon: CalendarCheck },
  // Email log (Phase 9c)
  Queued: T.wait, Sent: { tone: "success", icon: Send }, Suppressed: T.stop, Skipped: { tone: "warning", icon: SkipForward }, Failed: T.bad,
  // Reviews (Phase 9c)
  Visible: { tone: "success", icon: Eye }, Hidden: { tone: "neutral", icon: EyeOff },
  // Accounts (Phase 9c)
  Inactive: T.stop,
};

export default function StatusBadge({ status }) {
  if (!status) return null;
  const s = STATUS[status] || T.info;
  const Icon = s.icon;
  return (
    <Badge tone={s.tone} icon={false} className="whitespace-nowrap">
      <Icon aria-hidden="true" className="h-3 w-3 shrink-0" />{status}
    </Badge>
  );
}
