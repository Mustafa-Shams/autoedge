/**
 * StatusBadge — badge for entity statuses (reservations, test drives, enquiries, trade-ins, bookings, …).
 * Phase 8: kit Badge on the light theme. Every status shows an icon plus its text, so it never depends on colour.
 * Same props and the same status names as before (unknown statuses fall back to neutral with an info icon).
 */
import { Badge, Icons } from '../../ui/kit';

const T = {
  wait: { tone: 'warning', icon: Icons.Clock },
  info: { tone: 'info', icon: Icons.Info },
  good: { tone: 'success', icon: Icons.Check },
  bad: { tone: 'danger', icon: Icons.Alert },
  stop: { tone: 'neutral', icon: Icons.Close },
  star: { tone: 'accent', icon: Icons.Star },
};

const STATUS = {
  // Reservations
  Active: T.wait, Expired: T.bad, Cancelled: T.bad, Converted: T.good,
  // Test drives
  Requested: T.wait, Confirmed: T.info, Scheduled: T.info, Completed: T.good, Declined: T.bad, 'No-show': T.stop,
  // Enquiries
  Open: T.wait, Replied: T.info, Answered: T.info, Closed: T.stop,
  // Trade-ins
  Submitted: T.wait, 'Under Review': T.info, 'Offer Made': T.star, Accepted: T.good, Rejected: T.bad, Used: T.good,
  // Service bookings
  Booked: T.wait, Pending: T.wait, 'In Progress': T.info,
  // Restock requests
  Fulfilled: T.good, Withdrawn: T.stop,
  // Reviews
  Visible: T.good, Hidden: T.bad,
  // Vehicles
  Available: T.good, Reserved: T.wait, Sold: T.star,
  // Bank transactions
  deposit: T.good, reservation_hold: T.wait, reservation_refund: T.info, top_up: T.good, service_fee: T.star,
  service_refund: T.info, trade_in_credit: T.good,
  // Stock
  'In Stock': T.good, 'Out of Stock': T.bad, 'Low Stock': T.wait,
  // Published
  Published: T.good, Unpublished: T.stop,
};

export default function StatusBadge({ status, className = '' }) {
  if (!status) return null;
  const s = STATUS[status] || { tone: 'neutral', icon: Icons.Info };
  const Icon = s.icon;
  return (
    <Badge tone={s.tone} icon={false} className={`whitespace-nowrap ${className}`}>
      <Icon className="h-3 w-3 shrink-0" />{status}
    </Badge>
  );
}
