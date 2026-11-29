import { Link, NavLink } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { useNotifications } from '../../contexts/NotificationContext';
import { Dialog, Logo, MenuSquare } from '../../ui/kit';
import { SHOWROOM } from '../../config/showroom';

/**
 * Full-screen overlay menu. Built on the kit Dialog: page inert behind it (focus stays inside), Esc closes,
 * page scroll locked, focus returns to the menu square. Big numbered serif links enter with a stagger
 * (instant with reduced motion); the side column holds account links and the showroom's (demo) details.
 */
const MAIN = [
  { to: '/cars', label: 'Cars' },
  { to: '/compare', label: 'Compare' },
  { to: '/emi-calculator', label: 'EMI calculator' },
  { to: '/trade-in', label: 'Trade-in' },
  { to: '/service', label: 'Service' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

const ACCOUNT = [
  { to: '/account', label: 'Overview', end: true },
  { to: '/account/bank', label: 'Demo wallet' },
  { to: '/account/deals', label: 'My deals' },
  { to: '/account/purchases', label: 'My purchases' },
  { to: '/account/reservations', label: 'Reservations' },
  { to: '/account/test-drives', label: 'Test drives' },
  { to: '/account/enquiries', label: 'Enquiries' },
  { to: '/account/trade-ins', label: 'Trade-ins' },
  { to: '/account/garage', label: 'Garage' },
  { to: '/account/service-bookings', label: 'Service bookings' },
  { to: '/account/wishlist', label: 'Wishlist', count: 'wishlist' },
  { to: '/account/notifications', label: 'Notifications', count: 'unread' },
  { to: '/account/reviews', label: 'Reviews' },
  { to: '/account/profile', label: 'Profile' },
];

const smallLink = 'inline-flex min-h-[36px] items-center text-sm text-ink hover:text-accent transition-colors aria-[current=page]:text-accent aria-[current=page]:font-semibold';

export default function SiteMenu({ open, onClose, wishlistCount = 0, compareCount = 0 }) {
  const { customer, loggedIn, logout } = useAuth();
  const { unreadCount } = useNotifications();
  if (!open) return null;
  const counts = { wishlist: wishlistCount, unread: unreadCount };
  const main = [...MAIN, loggedIn ? { to: '/account', label: 'My account', end: true } : { to: '/login', label: 'Log in' }];

  return (
    <Dialog onClose={onClose} label="Site menu">
      <div id="site-menu" className="ae-fade-in flex min-h-full flex-col bg-paper">
        <div className="flex h-16 items-center justify-between border-b border-line bg-surface pl-4 sm:pl-6 lg:pl-8">
          <Link to="/" onClick={onClose} aria-label="AutoEdge Car Showroom home"><Logo variant="lockup" size="sm" decorative /></Link>
          <MenuSquare open onClick={onClose} controls="site-menu" />
        </div>

        <div className="ae-container grid flex-1 gap-12 py-10 lg:grid-cols-[1fr_20rem] lg:py-12">
          <nav aria-label="Site">
            <ol className="space-y-1 sm:space-y-2">
              {main.map((item, i) => (
                <li key={item.to} className="ae-menu-item" style={{ animationDelay: `${60 + i * 40}ms` }}>
                  <NavLink to={item.to} end={item.end} onClick={onClose} className="ae-menu-link py-1">
                    <span className="ae-menu-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <span className="ae-menu-text ae-display text-[clamp(1.9rem,min(6vw,7.2vh),4.25rem)]">
                      {item.label}
                      {item.to === '/compare' && compareCount > 0 && (
                        <span className="ae-label ml-3 align-middle text-ink-muted">({compareCount} selected)</span>
                      )}
                    </span>
                  </NavLink>
                </li>
              ))}
            </ol>
          </nav>

          <aside className="ae-menu-item space-y-10 lg:border-l lg:border-line lg:pl-10" style={{ animationDelay: '220ms' }}>
            <section aria-labelledby="menu-account">
              <h2 id="menu-account" className="ae-label mb-3 text-ink-muted">
                {loggedIn ? (customer?.full_name || 'My account') : 'Account'}
              </h2>
              {loggedIn ? (
                <ul className="grid grid-cols-2 gap-x-4 lg:grid-cols-1">
                  {ACCOUNT.map((link) => (
                    <li key={link.to}>
                      <NavLink to={link.to} end={link.end} onClick={onClose} className={smallLink}>
                        {link.label}
                        {link.count && counts[link.count] > 0 && (
                          <span className="ml-1.5 text-xs text-ink-muted">({counts[link.count]})</span>
                        )}
                      </NavLink>
                    </li>
                  ))}
                  <li>
                    <button type="button" onClick={() => { onClose(); logout(); }}
                      className="inline-flex min-h-[36px] items-center text-sm font-semibold text-danger hover:underline">
                      Log out
                    </button>
                  </li>
                </ul>
              ) : (
                <ul>
                  <li><NavLink to="/login" onClick={onClose} className={smallLink}>Log in</NavLink></li>
                  <li><NavLink to="/signup" onClick={onClose} className={smallLink}>Create an account</NavLink></li>
                  <li><NavLink to="/account/wishlist" onClick={onClose} className={smallLink}>Wishlist</NavLink></li>
                </ul>
              )}
            </section>

            <section aria-labelledby="menu-showroom" className="border-t border-line pt-6">
              <h2 id="menu-showroom" className="ae-label mb-3 text-ink-muted">{SHOWROOM.name}</h2>
              <address className="space-y-1.5 text-sm not-italic text-ink">
                <p>{SHOWROOM.address}</p>
                <p>{SHOWROOM.phone}</p>
                <p className="text-ink-muted">{SHOWROOM.hours}</p>
              </address>
              <p className="mt-3 text-xs text-ink-muted">AutoEdge is a university demo project. No real money is involved.</p>
            </section>
          </aside>
        </div>
      </div>
    </Dialog>
  );
}
