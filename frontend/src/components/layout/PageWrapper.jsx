import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { authApi } from "../../api/authApi";
import { authStore } from "../../store/authStore";
import ErrorBoundary from "../common/ErrorBoundary";
import LoadingSpinner from "../common/LoadingSpinner";
import ModalOverlay from "../common/ModalOverlay";
import Sidebar, { ModuleTabs } from "./Sidebar";
import Topbar from "./Topbar";
import { Alert } from "../../ui/kit";

const ACCESS_DENIED_TEXT = "You don't have access to that page, so you were taken to your home page.";

export default function PageWrapper() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Phase 9a fixes: the drawer (overlay + focus trap) can only mount below 1024px, even if something opens it there.
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onResize = () => { setIsDesktop(desktop.matches); if (desktop.matches) setSidebarOpen(false); };
    desktop.addEventListener('change', onResize);
    let active = true;
    function refreshSession() {
      const { token } = authStore.getState();
      authApi.me().then((user) => {
        if (active && authStore.getState().token === token) authStore.login(token, user);
      }).catch(() => {});
    }
    refreshSession();
    window.addEventListener("focus", refreshSession);
    return () => {
      desktop.removeEventListener('change', onResize);
      active = false;
      window.removeEventListener("focus", refreshSession);
    };
  }, []);

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Phase 10: skip link (first focusable element), same look as the storefront's. */}
      <a href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-surface focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-ae-lift">
        Skip to content
      </a>
      {/* Below 1024px the sidebar is a drawer (modal dialog: focus stays inside, Esc and the backdrop close it). */}
      {sidebarOpen && !isDesktop && <ModalOverlay aria-label="Staff navigation" className="ae-staff-drawer bg-black/60"
        onDismiss={() => setSidebarOpen(false)} onClick={e => { if (e.target === e.currentTarget) setSidebarOpen(false); }}>
        <Sidebar onClose={() => setSidebarOpen(false)} />
      </ModalOverlay>}
      <div className="fixed left-0 top-0 z-40 hidden h-screen lg:block">
        <Sidebar />
      </div>

      {/* Topbar */}
      <Topbar onMenuClick={() => setSidebarOpen(true)} />

      {/* Main content (white) */}
      <main id="main" tabIndex={-1} className="min-h-screen pt-16 outline-none lg:ml-64 [--ae-sticky-top:4rem]">
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8"><ModuleTabs pathname={location.pathname} />{location.state?.accessDenied && <Alert tone="info" role="status" className="mb-4">{ACCESS_DENIED_TEXT}</Alert>}<ErrorBoundary key={location.key}><Suspense fallback={<LoadingSpinner message="Loading…" rows={6} />}><Outlet /></Suspense></ErrorBoundary></div>
      </main>
    </div>
  );
}
