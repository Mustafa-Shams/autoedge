/* Staff navigation data (Phase 9a: moved out of Sidebar.jsx). Same items, groups and role filtering as before. */
import {
  LayoutDashboard, Car, Users, CalendarCheck, CalendarClock, ShoppingCart, Wrench, DollarSign, MessageSquare,
  Mail, Package, Star, ArrowRightLeft, Bookmark, UserCog,
} from "lucide-react";

export const navItems = [
  { to: "/deals", module: "sales", label: "Deals", icon: ShoppingCart },
  { to: "/dashboard", module: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/vehicles", module: "vehicles", label: "Vehicles", icon: Car },
  { to: "/customers", module: "customers", label: "Customers", icon: Users },
  { to: "/test-drives", module: "test_drives", label: "Test Drives", icon: CalendarCheck },
  { to: "/sales", module: "sales", label: "Sales and pickups", icon: ShoppingCart },
  { to: "/reservations", module: "reservations", label: "Reservations", icon: Bookmark },
  { to: "/service", module: "service", label: "Workshop jobs", icon: Wrench },
  { to: "/service-bookings", module: "service", label: "Service Bookings", icon: CalendarClock },
  { to: "/commissions", module: "commissions", label: "Commissions", icon: DollarSign },
  { to: "/trade-ins", module: "trade_ins", label: "Trade-Ins", icon: ArrowRightLeft },
  { to: "/restock-priority", module: "restock", label: "Restock Priority", icon: Package },
  { to: "/reviews", module: "reviews", label: "Reviews", icon: Star },
  { to: "/enquiries", module: "enquiries", label: "Enquiries", icon: MessageSquare },
  { to: "/email-log", module: "email_log", label: "Email Log", icon: Mail },
  { to: "/staff", module: "staff", label: "Staff", icon: UserCog },
];

export const groups = [
    ["Sales", ["sales", "reservations", "test_drives", "enquiries", "commissions"]],
    ["Inventory", ["vehicles", "trade_ins", "restock", "reviews"]],
    ["Service", ["service"]],
    ["Customers", ["customers"]],
    ["Administration", ["dashboard", "staff", "email_log"]],
  ];

/** Title for the top bar: the menu label of the current section ("Today" for /today). */
export function pageTitle(pathname) {
  if (pathname === "/today" || pathname.startsWith("/today/")) return "Today";
  if (pathname.startsWith("/change-password")) return "Change password";
  const item = [...navItems].sort((a, b) => b.to.length - a.to.length)
    .find((i) => pathname === i.to || pathname.startsWith(i.to + "/"));
  return item?.label ?? "AutoEdge";
}

const ROLE_LABELS = { manager: "Manager", sales_executive: "Sales Executive", technician: "Technician", receptionist: "Receptionist" };
export const roleLabel = (role) => ROLE_LABELS[role] ?? role;

