import { Icons } from '../../ui/kit';

/** Kit icon per notification type (Phase 8; replaces the old emoji icons). Decorative: the title says what it is. */
const BY_TYPE = {
  reservation: Icons.Calendar,
  test_drive: Icons.Car,
  enquiry: Icons.Message,
  trade_in: Icons.Refresh,
  restock: Icons.Check,
  service: Icons.Wrench,
  review: Icons.Star,
  welcome: Icons.Heart,
  system: Icons.Info,
};

export default function NotificationIcon({ type, className = 'h-5 w-5' }) {
  const Icon = BY_TYPE[type] || BY_TYPE.system;
  return (
    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-accent">
      <Icon className={className} />
    </span>
  );
}
