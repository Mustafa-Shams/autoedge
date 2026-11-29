import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut, X, Search, ListChecks } from "lucide-react";
import { groups, navItems, roleLabel } from "./navigation";
import { hasModuleAccess } from "../../utils/staffAccess";
import { useAuth } from "../../hooks/useAuth";
import { Logo, cx } from "../../ui/kit";

/*
 * Phase 9a: night sidebar (shield lockup, grouped modules, red active marker). Same items, same groups, same
 * role filtering (hasModuleAccess) and the same module search as before.
 */
export function ModuleTabs({ pathname }) {
  const { user } = useAuth();
  const active = navItems.find(item => pathname === item.to || pathname.startsWith(item.to + "/"));
  const group = groups.find(([, modules]) => modules.includes(active?.module));
  if (!group) return null;
  const items = navItems.filter(item => group[1].includes(item.module) && hasModuleAccess(user, item.module));
  if (items.length < 2) return null;
  return (
    <nav aria-label={group[0] + " sections"} className="ae-no-scrollbar -mx-1 mb-6 flex gap-1 overflow-x-auto border-b border-line px-1">
      {items.map(item => (
        <NavLink key={item.to} to={item.to} className={({ isActive }) => cx(
          "inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap border-b-2 px-3 text-sm transition-colors",
          isActive ? "border-accent font-semibold text-ink" : "border-transparent text-ink-muted hover:text-ink")}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

function SideLink({ to, onClose, icon: Icon, children }) {
  return (
    <NavLink to={to} onClick={onClose} className={({ isActive }) => cx(
      "relative flex min-h-[44px] lg:min-h-[40px] items-center gap-3 rounded-ae-sm px-3 text-sm transition-colors",
      isActive ? "bg-night-2 font-semibold text-white" : "text-night-muted hover:bg-night-2 hover:text-white")}>
      {({ isActive }) => (
        <>
          {isActive && <span aria-hidden="true" className="absolute inset-y-1.5 left-0 w-1 rounded-r bg-accent" />}
          {Icon && <Icon aria-hidden="true" className={cx("h-4 w-4 shrink-0", isActive && "text-accent-on-dark")} />}
          {children}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar({ onClose }) {
  const { role, user, logout } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const visibleItems = navItems.filter((item) => hasModuleAccess(user, item.module));
  return (
    <aside className="ae-scroll-dark flex h-dvh w-64 flex-col overflow-hidden bg-night text-white">
      {/* Logo + close (drawer only) */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
        <Logo variant="lockup" size="sm" tone="dark" />
        {onClose && (
          <button onClick={onClose} aria-label="Close menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-ae-sm text-night-muted hover:bg-night-2 hover:text-white lg:hidden">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav aria-label="Staff modules" className="ae-scroll-dark min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleItems.length > 0 && <SideLink to="/today" onClose={onClose} icon={ListChecks}>Today</SideLink>}
        <div className="relative my-3">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-night-muted" />
          <input aria-label="Find a staff module" placeholder="Find a module" type="search" value={search} onChange={e => setSearch(e.target.value)}
            className="min-h-[44px] lg:min-h-[40px] w-full rounded-ae-sm border border-white/15 bg-night-2 pl-9 pr-3 text-sm text-white placeholder:text-night-muted focus:border-accent-on-dark focus:outline-none" />
        </div>
        {groups.map(([name, modules]) => {
          const items = visibleItems.filter(i => modules.includes(i.module) && (name + " " + i.label).toLowerCase().includes(search.trim().toLowerCase()));
          return items.length > 0 && (
            <section key={name} aria-label={name} className="pt-3">
              <h2 className="ae-label px-3 pb-1 text-night-muted">{name}</h2>
              {items.map(({ to, label, icon }) => <SideLink key={to} to={to} onClose={onClose} icon={icon}>{label}</SideLink>)}
            </section>
          );
        })}
      </nav>

      {/* User info + logout */}
      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3">
          <span aria-hidden="true" className="ae-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-base text-white">
            {user?.full_name?.charAt(0)?.toUpperCase() ?? "U"}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user?.full_name ?? "User"}</p>
            <p className="text-xs text-night-muted">{roleLabel(role)}</p>
          </div>
        </div>
        <button onClick={handleLogout}
          className="flex min-h-[44px] lg:min-h-[40px] w-full items-center gap-2 rounded-ae-sm px-3 text-sm text-night-muted transition-colors hover:bg-night-2 hover:text-white">
          <LogOut aria-hidden="true" className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
