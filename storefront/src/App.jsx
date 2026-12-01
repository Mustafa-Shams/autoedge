import { lazy, Suspense, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import TopBar from './components/layout/TopBar';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import { RouteTransition, ScrollTopButton } from './components/layout/RouteEffects';
import AppRouter from './router/AppRouter';
import CompareBar from './components/cars/CompareBar';
import ErrorBoundary from './components/common/ErrorBoundary';
import { NotificationProvider } from './contexts/NotificationContext';

/**
 * App — site shell: skip link, thin top bar, sticky header with the full-screen menu, page content, dark footer,
 * route progress bar and page fade, floating scroll-to-top. BrowserRouter and QueryClientProvider are in main.jsx.
 * NotificationProvider gives the header, menu and OverviewPage a single unread count. Error boundaries (Q7): one
 * around the routes (resets on navigation, shell stays) and one around the whole shell.
 */
// Dev-only component gallery. import.meta.env.DEV is false in production builds, so this import is removed.
const UiGallery = import.meta.env.DEV ? lazy(() => import('./dev/UiGallery')) : null;

function Shell() {
  const mainRef = useRef(null);
  const { pathname } = useLocation();
  return (
    <NotificationProvider>
      <a href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-surface focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-ae-lift">
        Skip to content
      </a>
      <RouteTransition mainRef={mainRef} />
      <div className="flex min-h-screen flex-col">
        <TopBar />
        <Navbar />
        {/* Phase 10: main is at least one screen tall, so the footer never sits in view while a page loads and then jumps (CLS). */}
        <main id="main" ref={mainRef} tabIndex={-1} className="min-h-[100dvh] flex-1 focus:outline-none">
          <ErrorBoundary resetKey={pathname}>
            <AppRouter />
          </ErrorBoundary>
        </main>
        <Footer />
        {/* Compare bar: one instance, shown only on the cars list, car pages and the compare page */}
        <CompareBar />
      </div>
      <ScrollTopButton />
    </NotificationProvider>
  );
}

export default function App() {
  const { pathname } = useLocation();
  if (UiGallery && pathname === '/__ui') {
    return <Suspense fallback={null}><UiGallery /></Suspense>;
  }
  // Outer boundary: if the header, menu or footer itself fails, the error state is shown on its own.
  return <ErrorBoundary><Shell /></ErrorBoundary>;
}
