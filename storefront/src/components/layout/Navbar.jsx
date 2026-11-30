import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import useCompare from '../../hooks/useCompare';
import useWishlistCount from '../../hooks/useWishlistCount';
import { useNotifications } from '../../contexts/NotificationContext';
import { Logo, MenuSquare, SlantButton } from '../../ui/kit';
import SiteMenu from './SiteMenu';

/**
 * Sticky site header: direct links (desktop), centred AutoEdge wordmark, outline CTA and the accent menu square
 * that opens the full-screen menu. Mobile shows the wordmark and the menu square only; everything else is in the menu.
 */
function Count({ value, label }) {
  if (!value) return null;
  return (
    <>
      <span aria-hidden="true" className="ml-1.5 inline-flex min-w-[18px] items-center justify-center rounded-ae-sm bg-ink px-1 text-[10px] font-bold leading-[18px] text-white">
        {value > 99 ? '99+' : value}
      </span>
      <span className="sr-only"> ({label})</span>
    </>
  );
}

const navClass = 'ae-nav-link inline-flex min-h-[44px] items-center px-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:text-accent transition-colors';

export default function Navbar() {
  const { loggedIn } = useAuth();
  const { count: compareCount } = useCompare();
  const wishlistCount = useWishlistCount(loggedIn);
  const { unreadCount } = useNotifications();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="relative flex h-16 items-center pl-4 sm:pl-6 lg:pl-8">
        {/* Direct links (desktop) */}
        <nav aria-label="Main" className="hidden flex-1 items-center lg:flex">
          <NavLink to="/cars" className={navClass}>Cars</NavLink>
          <NavLink to="/compare" className={navClass}>
            Compare<Count value={compareCount} label={`${compareCount} cars selected`} />
          </NavLink>
          <NavLink to="/account/wishlist" className={navClass}>
            Wishlist<Count value={wishlistCount} label={`${wishlistCount} saved cars`} />
          </NavLink>
          {loggedIn
            ? <NavLink to="/account" end className={navClass}>Account</NavLink>
            : <NavLink to="/login" className={navClass}>Log in</NavLink>}
        </nav>

        {/* Logo lockup: left on mobile, centred on desktop */}
        <Link to="/" className="flex min-h-[44px] items-center lg:absolute lg:left-1/2 lg:-translate-x-1/2" aria-label="AutoEdge Car Showroom home">
          <span className="sm:hidden"><Logo variant="lockup" size="sm" decorative /></span>
          <span className="hidden sm:block"><Logo variant="lockup" size="md" decorative /></span>
        </Link>

        <div className="ml-auto flex items-center gap-3 lg:ml-0">
          <span className="hidden sm:block">
            <SlantButton as={Link} to="/cars" style={{ '--ae-split-drop': '8px', marginBottom: 0 }}>Browse cars</SlantButton>
          </span>
          <span className="relative">
            <MenuSquare open={menuOpen} controls="site-menu" onClick={() => setMenuOpen(true)} />
            {unreadCount > 0 && (
              <span aria-hidden="true" className="pointer-events-none absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-white ring-2 ring-accent" />
            )}
          </span>
        </div>
      </div>

      <SiteMenu open={menuOpen} onClose={() => setMenuOpen(false)} wishlistCount={wishlistCount} compareCount={compareCount} />
    </header>
  );
}
