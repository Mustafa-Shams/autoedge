import { useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { Icons, cx } from '../../ui/kit';

/**
 * AccountLayout — navigation for all /account/* pages (Phase 8: light theme).
 * Desktop (lg+): a paper sidebar with the user card and the 14 links; the active link has a red left bar and ink
 * text. Below lg: the same links as a horizontal tab strip (scrolls on its own, no page sideways scroll; the active
 * tab is scrolled into view and underlined in red). The page content renders through <Outlet />.
 */

const SIDEBAR_LINKS = [
  {
    to: '/account',
    label: 'Overview',
    exact: true,
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  { to: '/account/deals', label: 'My deals', icon: <Icons.Tag className="h-5 w-5" /> },
  { to: '/account/purchases', label: 'My purchases', icon: <Icons.Receipt className="h-5 w-5" /> },
  {
    to: '/account/bank',
    label: 'Demo wallet',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
      </svg>
    ),
  },
  {
    to: '/account/reservations',
    label: 'Reservations',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 010 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 010-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375z" />
      </svg>
    ),
  },
  {
    to: '/account/test-drives',
    label: 'Test drives',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
      </svg>
    ),
  },
  {
    to: '/account/enquiries',
    label: 'Enquiries',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
      </svg>
    ),
  },
  {
    to: '/account/trade-ins',
    label: 'Trade-ins',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
      </svg>
    ),
  },
  {
    to: '/account/garage',
    label: 'Garage',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
      </svg>
    ),
  },
  {
    to: '/account/service-bookings',
    label: 'Service bookings',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17l-5.648 3.01-.198-6.197 4.476-4.444 7.392-1.047-1.047 7.392-4.476 4.444-6.197-.198 3.01-5.648z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75" />
      </svg>
    ),
  },
  {
    to: '/account/wishlist',
    label: 'Wishlist',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
      </svg>
    ),
  },
  {
    to: '/account/reviews',
    label: 'Reviews',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
      </svg>
    ),
  },
  {
    to: '/account/notifications',
    label: 'Notifications',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
      </svg>
    ),
  },
  {
    to: '/account/profile',
    label: 'Profile',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
      </svg>
    ),
  },
];

export default function AccountLayout() {
  const { customer } = useAuth();
  const { pathname } = useLocation();
  const strip = useRef(null);

  // Keep the active tab visible in the mobile strip.
  useEffect(() => {
    const active = strip.current?.querySelector('[aria-current="page"]');
    if (active && strip.current.scrollWidth > strip.current.clientWidth) {
      strip.current.scrollTo({ left: active.offsetLeft - 16, behavior: 'auto' });
    }
  }, [pathname]);

  const initial = customer?.full_name?.[0]?.toUpperCase() || 'U';

  return (
    <div className="bg-paper text-ink">
      {/* Mobile and tablet: tab strip */}
      <nav aria-label="Account sections" className="ae-account-nav sticky top-16 z-20 border-b border-line bg-paper lg:hidden">
        <div ref={strip} className="ae-no-scrollbar flex overflow-x-auto px-4 sm:px-6">
          {SIDEBAR_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.exact}
              className={({ isActive }) => cx('ae-label inline-flex min-h-[48px] shrink-0 items-center whitespace-nowrap border-b-2 px-3',
                isActive ? 'border-accent text-ink' : 'border-transparent text-ink-muted hover:text-ink')}>
              {link.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="ae-container py-8 lg:py-12">
        <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
          {/* Desktop sidebar */}
          <aside className="hidden w-64 shrink-0 lg:block">
            <div className="sticky top-24 space-y-4">
              <div className="flex items-center gap-3 rounded-ae border border-line p-4">
                <span aria-hidden="true" className="ae-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-night text-lg text-white">{initial}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{customer?.full_name || 'Customer'}</p>
                  <p className="truncate text-xs text-ink-muted">{customer?.email || ''}</p>
                </div>
              </div>
              <nav aria-label="Account sections" className="overflow-hidden rounded-ae border border-line">
                {SIDEBAR_LINKS.map((link, i) => (
                  <NavLink key={link.to} to={link.to} end={link.exact}
                    className={({ isActive }) => cx('relative flex min-h-[44px] items-center gap-3 px-4 py-2.5 text-sm transition-colors',
                      i > 0 && 'border-t border-line',
                      isActive ? 'bg-ink/[0.03] font-semibold text-ink' : 'text-ink-muted hover:bg-ink/[0.03] hover:text-ink')}>
                    {({ isActive }) => (
                      <>
                        {isActive && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-accent" />}
                        <span className={isActive ? 'text-accent' : ''}>{link.icon}</span>
                        {link.label}
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>
          </aside>

          {/* Page content (the shell already provides <main>) */}
          <div className="ae-account min-w-0 flex-1">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
