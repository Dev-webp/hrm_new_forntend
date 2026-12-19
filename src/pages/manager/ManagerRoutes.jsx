import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import PageLoading from "../../components/PageLoading";
import RouteErrorBoundary from "../../components/RouteErrorBoundary";
import { getPlaceholderManagerRoutes } from "../../config/managerNav";
import { getStoredRole } from "../../utils/auth";
import ManagerPlaceholder from "./ManagerPlaceholder";

const OpsRoutes = lazy(() => import("../../modules/ops/OpsRoutes"));
const ManagerAttendance = lazy(() => import("./ManagerAttendance"));
const ManagerAttendanceAnalysis = lazy(() => import("./ManagerAttendanceAnalysis"));
const ManagerBreaks = lazy(() => import("./ManagerBreaks"));
const ManagerCalendar = lazy(() => import("./ManagerCalendar"));
const ManagerDashboard = lazy(() => import("./ManagerDashboard"));
const ManagerDepartment = lazy(() => import("./ManagerDepartment"));
const ManagerEmployee = lazy(() => import("./ManagerEmployee"));
const ManagerLeave = lazy(() => import("./ManagerLeave"));
const ManagerNotifications = lazy(() => import("./ManagerNotifications"));
const ManagerPayslip = lazy(() => import("./ManagerPayslip"));
const Leads = lazy(() => import("../../modules/crm/Leads"));
const Customers = lazy(() => import("../../modules/crm/Customers"));
const LeadProfileHistory = lazy(() => import("../../modules/crm/LeadProfilesHistory"));

const Invoices = lazy(() => import("../../modules/invoice/Invoices"));
const ApprovalRequests = lazy(() => import("../../modules/invoice/ApprovalRequests"));
const DiscountApprovals = lazy(() => import("../../modules/invoice/DiscountApprovals"));
const Quotes = lazy(() => import("../../modules/invoice/Quotes"));
const Payments = lazy(() => import("../../modules/invoice/Payments"));
const Expenses = lazy(() => import("../../modules/invoice/Expenses"));

const InvoiceReports = lazy(() => import("../../modules/invoice/Reports"));
const InvoiceDashboard = lazy(() => import("../../modules/invoice/Dashboard"));
const Items = lazy(() => import("../../modules/invoice/Items"));
const Courses = lazy(() => import("../../modules/invoice/Courses"));


const PLACEHOLDER_TITLES = {
  employees: "Employees",
  attendance: "Attendance",
  department: "Department",
  calendar: "Calendar",
  breaks: "Breaks",
  leave: "Leave",
  notifications: "Notifications",
  settings: "Settings",
};

function ManagerRoutes() {
  const role = getStoredRole();
  if (role === "SUB_ADMIN") {
    return <Navigate to="/sub-admin" replace />;
  }
  if (role && role !== "MANAGER") {
    return <Navigate to="/home" replace />;
  }

  const placeholderSlugs = getPlaceholderManagerRoutes().map((path) =>
    path.replace(/^\/manager\/?/, "")
  );

  return (
    <RouteErrorBoundary title="Manager module error">
      <Suspense fallback={<PageLoading label="Loading manager module…" />}>
        <Routes>
          <Route index element={<ManagerDashboard />} />
          <Route path="attendance" element={<ManagerAttendance />} />
          <Route path="attendance-analysis" element={<ManagerAttendanceAnalysis />} />
          <Route path="employees" element={<ManagerEmployee />} />
          <Route path="leave" element={<ManagerLeave />} />
          <Route path="breaks" element={<ManagerBreaks />} />
          <Route path="calendar" element={<ManagerCalendar />} />
          <Route path="department" element={<ManagerDepartment />} />
          <Route path="notifications" element={<ManagerNotifications />} />
          <Route path="payslip" element={<ManagerPayslip />} />


          <Route path="crm/leads" element={<Leads />} />
<Route path="crm/customers" element={<Customers />} />
<Route path="crm/lead-history/:id" element={<LeadProfileHistory />} />

<Route path="invoice/invoices" element={<Invoices />} />
<Route path="invoice/approvals" element={<ApprovalRequests />} />
<Route path="invoice/discount-approvals" element={<DiscountApprovals />} />
<Route path="invoice/quotes" element={<Quotes />} />
<Route path="invoice/payments" element={<Payments />} />
<Route path="invoice/expenses" element={<Expenses />} />

<Route path="invoice/reports" element={<InvoiceReports />} />
<Route path="invoice/dashboard" element={<InvoiceDashboard />} />
<Route path="invoice/items" element={<Items />} />
<Route path="courses" element={<Courses />} />

        {placeholderSlugs.map((slug) => (
          <Route
            key={slug}
            path={slug}
            element={
              <ManagerPlaceholder
                title={PLACEHOLDER_TITLES[slug] || "Manager module"}
              />
            }
          />
        ))}

          <Route path="ops/*" element={<OpsRoutes />} />

          <Route path="*" element={<ManagerPlaceholder title="Manager module" />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}

export default ManagerRoutes;





