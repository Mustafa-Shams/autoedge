import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AppRouter from './router/AppRouter';
import { NotificationProvider } from './contexts/NotificationContext';

/**
 * App — root component that wraps all pages with Navbar + Footer.
 * BrowserRouter and QueryClientProvider are in main.jsx.
 * NotificationProvider gives Navbar + OverviewPage a single source of truth.
 */
// Dev-only component gallery. import.meta.env.DEV is false in production builds, so this import is removed.
const UiGallery = import.meta.env.DEV ? lazy(() => import('./dev/UiGallery')) : null;

export default function App() {
  const { pathname } = useLocation();
  if (UiGallery && pathname === '/__ui') {
    return <Suspense fallback={null}><UiGallery /></Suspense>;
  }
  return (
    <NotificationProvider>
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1">
          <AppRouter />
        </main>
        <Footer />
      </div>
    </NotificationProvider>
  );
}
