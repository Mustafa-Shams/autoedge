import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { useNotifications } from '../../contexts/NotificationContext';

/**
 * Thin dark bar above the header (tablet and desktop). Scrolls away; the main header stays sticky.
 * Logged out: demo note + Log in / Sign up. Logged in: demo wallet, notifications (unread count), name, Log out.
 */
const linkClass = 'inline-flex min-h-[32px] items-center px-2 text-night-muted hover:text-white transition-colors';

export default function TopBar() {
  const { customer, loggedIn, logout } = useAuth();
  const { unreadCount } = useNotifications();
  return (
    <div className="hidden bg-night text-xs md:block">
      <div className="ae-container flex h-8 items-center justify-between">
        <p className="text-night-muted">Demo showroom · no real money is involved</p>
        <nav aria-label="Account shortcuts" className="flex items-center">
          {loggedIn ? (
            <>
              <Link to="/account/bank" className={linkClass}>Demo wallet</Link>
              <Link to="/account/notifications" className={linkClass}
                aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}>
                Notifications
                {unreadCount > 0 && (
                  <span aria-hidden="true" className="ml-1.5 rounded-ae-sm bg-accent-on-dark px-1.5 text-[10px] font-bold text-night">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
              <Link to="/account" className={`${linkClass} max-w-[14rem] truncate text-white`}>
                {customer?.full_name || 'My account'}
              </Link>
              <button type="button" onClick={logout} className={linkClass}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className={linkClass}>Log in</Link>
              <Link to="/signup" className={`${linkClass} text-white`}>Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </div>
  );
}
