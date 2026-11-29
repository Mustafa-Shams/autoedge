import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import ErrorBoundary from "../components/common/ErrorBoundary";
import PageWrapper from "../components/layout/PageWrapper";
import ProtectedRoute from "./ProtectedRoute";
import { useAuth } from "../hooks/useAuth";
import { staffHome } from "../utils/staffAccess";

import ChangePasswordPage from "../pages/auth/ChangePasswordPage";
import LoginPage from "../pages/auth/LoginPage";
const DashboardPage = lazy(() => import("../pages/dashboard/DashboardPage"));
const AccessUnavailablePage = lazy(() => import("../pages/access/AccessUnavailablePage"));
const TodayPage = lazy(() => import("../pages/dashboard/TodayPage"));
const VehiclesPage = lazy(() => import("../pages/vehicles/VehiclesPage"));
const VehicleDetailPage = lazy(() => import("../pages/vehicles/VehicleDetailPage"));
const VehicleFormPage = lazy(() => import("../pages/vehicles/VehicleFormPage"));
const CustomersPage = lazy(() => import("../pages/customers/CustomersPage"));
const CustomerFormPage = lazy(() => import("../pages/customers/CustomerFormPage"));
const TestDrivesPage = lazy(() => import("../pages/testdrives/TestDrivesPage"));
const TestDriveFormPage = lazy(() => import("../pages/testdrives/TestDriveFormPage"));
const DealsPage = lazy(() => import("../pages/sales/DealsPage"));
const SalesPage = lazy(() => import("../pages/sales/SalesPage"));
const SaleFormPage = lazy(() => import("../pages/sales/SaleFormPage"));
const ServicePage = lazy(() => import("../pages/service/ServicePage"));
const ServiceFormPage = lazy(() => import("../pages/service/ServiceFormPage"));
const CommissionsPage = lazy(() => import("../pages/commissions/CommissionsPage"));
const EnquiriesPage = lazy(() => import("../pages/enquiries/EnquiriesPage"));
const EnquiryThreadPage = lazy(() => import("../pages/enquiries/EnquiryThreadPage"));
const RestockPriorityPage = lazy(() => import("../pages/restock/RestockPriorityPage"));
const ReviewModerationPage = lazy(() => import("../pages/reviews/ReviewModerationPage"));
const TradeInsStaffPage = lazy(() => import("../pages/tradeins/TradeInsPage"));
const ServiceBookingsStaffPage = lazy(() => import("../pages/servicebookings/ServiceBookingsStaffPage"));
const EmailLogPage = lazy(() => import("../pages/emaillog/EmailLogPage"));
const ReservationsStaffPage = lazy(() => import("../pages/reservations/ReservationsStaffPage"));
const StaffPage = lazy(() => import("../pages/staff/StaffPage"));
const StaffDetailPage = lazy(() => import("../pages/staff/StaffDetailPage"));
const StaffFormPage = lazy(() => import("../pages/staff/StaffFormPage"));
const TechnicianDetailPage = lazy(() => import("../pages/staff/TechnicianDetailPage"));

// Phase 10: every staff page is its own chunk (route-level code splitting); PageWrapper shows the loading
// skeleton while a page chunk loads. Login and change password stay in the main bundle.
// Dev-only component gallery. import.meta.env.DEV is false in production builds, so this import is removed.
const UiGallery = import.meta.env.DEV ? lazy(() => import("../dev/UiGallery")) : null;

const ALL_ROLES = ["manager", "sales_executive", "technician", "receptionist"];
const MANAGER = ["manager"];
const MANAGER_SALES = ["manager", "sales_executive"];
const MANAGER_SALES_RECEP = ["manager", "sales_executive", "receptionist"];
const MANAGER_TECH_RECEP = ["manager", "technician", "receptionist"];

const staffRoutes = [
  ["/dashboard", DashboardPage, MANAGER, "dashboard"],
  ["/vehicles", VehiclesPage, ALL_ROLES, "vehicles"],
  ["/vehicles/new", VehicleFormPage, MANAGER_SALES, "vehicles", true],
  ["/vehicles/:id/edit", VehicleFormPage, MANAGER_SALES, "vehicles", true],
  ["/vehicles/:id", VehicleDetailPage, ALL_ROLES, "vehicles"],
  ["/customers", CustomersPage, MANAGER_SALES_RECEP, "customers"],
  ["/customers/new", CustomerFormPage, MANAGER_SALES_RECEP, "customers", true],
  ["/customers/:id/edit", CustomerFormPage, MANAGER_SALES_RECEP, "customers", true],
  ["/test-drives", TestDrivesPage, MANAGER_SALES_RECEP, "test_drives"],
  ["/test-drives/new", TestDriveFormPage, MANAGER_SALES_RECEP, "test_drives", true],
  ["/test-drives/:id/edit", TestDriveFormPage, MANAGER_SALES_RECEP, "test_drives", true],
  ["/deals", DealsPage, MANAGER_SALES, "sales"],
  ["/deals/:id", DealsPage, MANAGER_SALES, "sales"],
  ["/sales", SalesPage, MANAGER_SALES, "sales"],
  ["/sales/new", SaleFormPage, MANAGER_SALES, "sales", true],
  ["/service", ServicePage, MANAGER_TECH_RECEP, "service"],
  ["/service/new", ServiceFormPage, MANAGER_TECH_RECEP, "service", true],
  ["/service/:id/edit", ServiceFormPage, ["manager", "technician"], "service", true],
  ["/commissions", CommissionsPage, MANAGER_SALES, "commissions"],
  ["/trade-ins", TradeInsStaffPage, MANAGER_SALES, "trade_ins"],
  ["/restock-priority", RestockPriorityPage, MANAGER_SALES, "restock"],
  ["/reviews", ReviewModerationPage, MANAGER, "reviews"],
  ["/service-bookings", ServiceBookingsStaffPage, MANAGER_TECH_RECEP, "service"],
  ["/enquiries", EnquiriesPage, MANAGER_SALES_RECEP, "enquiries"],
  ["/enquiries/:id", EnquiryThreadPage, MANAGER_SALES_RECEP, "enquiries"],
  ["/email-log", EmailLogPage, MANAGER, "email_log"],
  ["/reservations", ReservationsStaffPage, MANAGER_SALES_RECEP, "reservations"],
  ["/staff", StaffPage, MANAGER, "staff"],
  ["/staff/new", StaffFormPage, MANAGER, "staff", true],
  ["/staff/:id", StaffDetailPage, MANAGER, "staff"],
  ["/staff/:id/edit", StaffFormPage, MANAGER, "staff", true],
  ["/staff/technicians/:id", TechnicianDetailPage, MANAGER, "staff"],
];

function StaffHome() {
  const { user } = useAuth();
  return <Navigate to={staffHome(user)} replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {UiGallery && <Route path="/__ui" element={<Suspense fallback={null}><UiGallery /></Suspense>} />}
        <Route path="/login" element={<ErrorBoundary><LoginPage /></ErrorBoundary>} />
        <Route element={<ProtectedRoute><Outlet /></ProtectedRoute>}>
          <Route path="/change-password" element={<ErrorBoundary><ChangePasswordPage /></ErrorBoundary>} />
          <Route element={<PageWrapper />}>
            <Route path="/access-unavailable" element={<AccessUnavailablePage />} />
            <Route path="/" element={<StaffHome />} />
            <Route path="/today" element={<TodayPage />} />
            {staffRoutes.map(([path, Page, roles, module, write]) => (
              <Route key={path} path={path} element={
                <ProtectedRoute allowedRoles={roles} module={module} write={write}>
                  <Page />
                </ProtectedRoute>
              } />
            ))}
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
