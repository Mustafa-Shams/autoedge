import { useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { Badge } from "../../ui/kit";
import { pageTitle, roleLabel } from "./navigation";

/*
 * Phase 9a: white top bar with the section title (plain text; each page has its own h1), the user's name, a role
 * badge (text, not colour alone) and Logout. The menu button opens the sidebar drawer below 1024px.
 * The staff portal has no notification bell today, so none is shown.
 */
export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, user, logout } = useAuth();

  return (
    <header className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-3 sm:px-6 lg:left-64">
      <div className="flex min-w-0 items-center gap-2">
        <button onClick={onMenuClick} aria-label="Open menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-ae-sm text-ink hover:bg-ink/[0.05] lg:hidden">
          <Menu className="h-5 w-5" />
        </button>
        <p className="truncate text-base font-semibold text-ink">{pageTitle(location.pathname)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <span className="hidden text-sm text-ink-muted md:block">{user?.full_name}</span>
        <Badge tone="neutral" icon={false}><span className="sr-only">Role: </span>{roleLabel(role)}</Badge>
        <button type="button" onClick={() => { logout(); navigate("/login"); }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-ae-sm px-2 text-sm font-semibold text-ink hover:text-accent sm:px-3">
          <LogOut aria-hidden="true" className="h-4 w-4" />
          <span className="sr-only sm:not-sr-only">Logout</span>
        </button>
      </div>
    </header>
  );
}
