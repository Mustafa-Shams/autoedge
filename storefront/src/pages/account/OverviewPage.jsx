/**
 * OverviewPage — account overview with shortcuts, active reservations, upcoming events, unread count.
 * Spec 11.2. Uses NotificationContext for unread count (single source of truth with Navbar).
 * Phase 8: kit stat cards, recent activity (the latest notifications from the existing endpoint, cached with
 * TanStack Query), quick actions with kit icons (no emoji).
 */
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAuth from '../../hooks/useAuth';
import { useNotifications } from '../../contexts/NotificationContext';
import { getNotifications } from '../../api/storeApi';
import NotificationIcon from '../../components/account/NotificationIcon';
import BackButton from '../../components/common/BackButton';
import { formatAccountRelative } from '../../utils/accountDates';
import { Alert, Icons, Skeleton, SlantButton } from '../../ui/kit';

const SHORTCUTS = [
  { to: '/account/bank', label: 'Bank Account', icon: Icons.Wallet, desc: 'View balance and transactions' },
  { to: '/account/reservations', label: 'Reservations', icon: Icons.Key, desc: 'Manage your reservations' },
  { to: '/account/test-drives', label: 'Test Drives', icon: Icons.MapPin, desc: 'Upcoming test drives' },
  { to: '/account/enquiries', label: 'Enquiries', icon: Icons.Info, desc: 'Your conversations' },
  { to: '/account/trade-ins', label: 'Trade-Ins', icon: Icons.Refresh, desc: 'Vehicle trade-in requests' },
  { to: '/account/garage', label: 'Garage', icon: Icons.Key, desc: 'Your vehicles' },
  { to: '/account/service-bookings', label: 'Service Bookings', icon: Icons.Wrench, desc: 'Scheduled services' },
  { to: '/account/wishlist', label: 'Wishlist', icon: Icons.Heart, desc: 'Saved vehicles' },
  { to: '/account/reviews', label: 'Reviews', icon: Icons.Star, desc: 'Your reviews' },
];

function Stat({ to, label, value, hint, icon: Icon }) {
  return (
    <Link to={to} className="group flex items-start justify-between gap-4 rounded-ae border border-line p-5 transition-colors hover:border-ink">
      <div className="min-w-0">
        <p className="ae-label text-ink-muted">{label}</p>
        <p className="ae-display ae-tabular mt-2 truncate text-3xl text-ink">{value}</p>
        {hint && <p className="mt-1 truncate text-sm text-ink-muted">{hint}</p>}
      </div>
      <Icon className="h-6 w-6 shrink-0 text-accent" />
    </Link>
  );
}

export default function OverviewPage() {
  const { customer } = useAuth();
  const { unreadCount } = useNotifications();
  const recent = useQuery({
    queryKey: ['overview-recent', customer?.customer_id],
    queryFn: async () => (await getNotifications({ page: 1, page_size: 5 })).data.items || [],
  });

  return (
    <div className="space-y-10">
      <BackButton fallback="/" label="Back" className="-mb-4" />
      {/* Welcome */}
      <header>
        <p className="ae-label text-ink-muted">My account</p>
        <h1 className="mt-2">Welcome back, {customer?.full_name?.split(' ')[0] || 'there'}!</h1>
        <p className="mt-2 text-ink-muted">Here&apos;s your account overview</p>
      </header>

      {/* Quick stats */}
      <section aria-label="At a glance" className="grid gap-4 sm:grid-cols-3">
        <Stat to="/account/notifications" label="Unread notifications" value={unreadCount} icon={Icons.Info} />
        <Stat to="/cars" label="Browse cars" value="Showroom" hint="Find your next vehicle" icon={Icons.ChevronRight} />
        <Stat to="/account/profile" label="Profile" value={customer?.full_name?.split(' ')[0] || 'You'} hint={customer?.email || ''} icon={Icons.Key} />
      </section>

      {/* Recent activity */}
      <section aria-labelledby="recent-title">
        <div className="flex items-end justify-between gap-4">
          <h2 id="recent-title" className="ae-display text-2xl uppercase">Recent activity</h2>
          <Link to="/account/notifications" className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold">All notifications</Link>
        </div>
        <div className="mt-4">
          {recent.isPending ? (
            <div className="space-y-2" role="status" aria-label="Loading recent activity">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-ae" />)}
            </div>
          ) : recent.isError ? (
            <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => recent.refetch()}>Retry</button>}>
              Recent activity could not be loaded.
            </Alert>
          ) : recent.data.length === 0 ? (
            <p className="rounded-ae border border-dashed border-line px-5 py-8 text-center text-sm text-ink-muted">
              No activity yet. Reserve a car, book a test drive or send an enquiry and updates will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-line rounded-ae border border-line">
              {recent.data.map((n) => (
                <li key={n.notification_id} className="flex items-start gap-3 p-4">
                  <NotificationIcon type={n.type} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {n.title}
                      {!n.is_read && <span className="ae-label inline-flex items-center gap-1 text-accent"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />Unread</span>}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-sm text-ink-muted">{n.message}</p>
                    <p className="mt-1 text-xs text-ink-muted">{formatAccountRelative(n.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Quick actions */}
      <section aria-labelledby="quick-title">
        <h2 id="quick-title" className="ae-display text-2xl uppercase">Quick actions</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SHORTCUTS.map(({ to, label, icon: Icon, desc }) => (
            <li key={to}>
              <Link to={to} className="flex min-h-[64px] items-center gap-3 rounded-ae border border-line p-4 transition-colors hover:border-ink">
                <Icon className="h-5 w-5 shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block truncate text-xs text-ink-muted">{desc}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <SlantButton as={Link} to="/cars" className="mt-6">Browse cars</SlantButton>
      </section>
    </div>
  );
}
