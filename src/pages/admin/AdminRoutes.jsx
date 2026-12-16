import { lazy, Suspense, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import PageLoading from "../../components/PageLoading";
import RouteErrorBoundary from "../../components/RouteErrorBoundary";
import { getPlaceholderAdminRoutes } from "../../config/adminNav";
import { getStoredRole } from "../../utils/auth";
import AdminPlaceholder from "./AdminPlaceholder";

// ======================================================
// ADMIN MODULES
// ======================================================

const AdminAttendance = lazy(() => import("./AdminAttendance"));
const ManagerAttendance = lazy(() => import("../manager/ManagerAttendance"));
const AdminAttendanceAnalysis = lazy(
  () => import("./AdminAttendanceAnalysis")
);
const AdminBreaks = lazy(() => import("./AdminBreaks"));
const ManagerBreaks = lazy(() => import("../manager/ManagerBreaks"));
const AdminCalendar = lazy(() => import("./AdminCalendar"));
const AdminDashboard = lazy(() => import("./AdminDashboard"));
const AdminOverview = lazy(() => import("./AdminOverview"));
const OverallDashboard = lazy(() => import("../OverallDashboard"));
const AdminEmployees = lazy(() => import("./AdminEmployees"));
const AdminLeave = lazy(() => import("./AdminLeave"));
const AdminActivityLogs = lazy(() => import("./AdminActivityLogs"));
const AdminDepartment = lazy(() => import("./AdminDepartment"));
const AdminNotifications = lazy(() => import("./AdminNotifications"));
const AdminPayslip = lazy(() => import("./AdminPayslip"));
const AdminOfferLetters = lazy(() => import("./AdminOfferLetters"));
const OfferLetter = lazy(() => import("./OfferLetter"));
const ExperienceLetter = lazy(() => import("./ExperienceLetter"));
const LettersHome = lazy(() => import("./LettersHome"));
const AdminProfile = lazy(() => import("./AdminProfile"));
const ShiftManagement = lazy(() => import("./ShiftManagement"));
const AdminTasks = lazy(() => import("./AdminTasks"));
const AWIManagement = lazy(() => import("./AWIManagement"));
const AdminOnboarding = lazy(() => import("./AdminOnboarding"));
const AdminOffboarding = lazy(() => import("./AdminOffboarding"));
const LifecycleOnboarding = lazy(() => import("./LifecycleOnboarding"));
const EmployeePayslip = lazy(() => import("../employee/EmployeePayslip"));


const ApprovalRequests = lazy(() => import("../../modules/invoice/ApprovalRequests"));
const DiscountApprovals = lazy(() => import("../../modules/invoice/DiscountApprovals"));
const RejectedInvoices = lazy(() => import("../../modules/invoice/RejectedInvoices"));


// ======================================================
// CRM MODULES
// ======================================================

const Leads = lazy(() => import("../../modules/crm/Leads"));
const Customers = lazy(() => import("../../modules/crm/Customers"));
const LeadProfileHistory = lazy(
  () => import("../../modules/crm/LeadProfilesHistory")
);

// ======================================================
// INVOICE MODULES
// ======================================================

const InvoiceDashboard = lazy(
  () => import("../../modules/invoice/Dashboard")
);

const Invoices = lazy(
  () => import("../../modules/invoice/Invoices")
);

const Quotes = lazy(
  () => import("../../modules/invoice/Quotes")
);

const Payments = lazy(
  () => import("../../modules/invoice/Payments")
);

const Expenses = lazy(
  () => import("../../modules/invoice/Expenses")
);



const InvoiceReports = lazy(
  () => import("../../modules/invoice/Reports")
);

const Items = lazy(
  () => import("../../modules/invoice/Items")
);

const Courses = lazy(
  () => import("../../modules/invoice/Courses")
);

const InvoiceEmployees = lazy(
  () => import("../../modules/invoice/Employees")
);

// ======================================================
// OPS MODULES
// ======================================================

const OpsRoutes = lazy(() => import("../../modules/ops/OpsRoutes"));

// ======================================================
// ADMIN ROUTES
// ======================================================

// HR may only reach the OPS employee-management pages inside the
// OPS portal; every other OPS section redirects to their payslip.
function HrOpsGate({ children }) {
  const { pathname } = useLocation();
  if (!/\/admin\/ops\/employees/.test(pathname)) {
    return <Navigate to="/admin/my-payslip" replace />;
  }
  return children;
}

function AdminRoutes() {
  const today = new Date();

  const [currentBranch, setCurrentBranch] = useState("all");

  const [currentMonthStr, setCurrentMonthStr] = useState(() => {
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");

    return `${year}-${month}`;
  });

  const role = getStoredRole();

  // ======================================================
  // ROLE PROTECTION
  // ======================================================

  if (role === "SUB_ADMIN") {
    return <Navigate to="/sub-admin" replace />;
  }

  // HR uses the admin portal but is excluded from admin payroll,
  // activity logs, and notifications.
  const isHr = role === "HR";
  const hrBlocked = (element) =>
    isHr ? <Navigate to="/admin/my-payslip" replace /> : element;

  if (role && role !== "SUPER_ADMIN" && role !== "HR") {
    return <Navigate to="/home" replace />;
  }

  // ======================================================
  // PLACEHOLDER ROUTES
  // ======================================================

  const placeholderSlugs = getPlaceholderAdminRoutes().map((path) =>
    path.replace("/admin/", "")
  );

  const placeholderProps = {
    branch: currentBranch,
    month: currentMonthStr,
    onBranchChange: setCurrentBranch,
    onMonthChange: setCurrentMonthStr,
  };

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <RouteErrorBoundary title="Admin module error">
      <Suspense
        fallback={<PageLoading label="Loading admin module…" />}
      >
        <Routes>

          {/* ==================================================
              ADMIN DASHBOARD
          ================================================== */}

          <Route
            index
            element={isHr ? <AdminDashboard /> : <AdminOverview />}
          />

          <Route
            path="overview"
            element={isHr ? <Navigate to="/admin/dashboard" replace /> : <AdminOverview />}
          />

          <Route
            path="dashboard"
            element={<AdminDashboard />}
          />

          <Route
            path="overall-dashboard"
            element={<OverallDashboard />}
          />

          {/* ==================================================
              EMPLOYEES
          ================================================== */}

          <Route
            path="employees"
            element={<AdminEmployees />}
          />

          {/* ==================================================
              ATTENDANCE
          ================================================== */}

          <Route
            path="attendance"
            element={isHr ? <ManagerAttendance /> : <AdminAttendance />}
          />

          <Route
            path="attendance-analysis"
            element={<AdminAttendanceAnalysis />}
          />

          {/* ==================================================
              BREAKS
          ================================================== */}

          <Route
            path="breaks"
            element={isHr ? <ManagerBreaks /> : <AdminBreaks />}
          />

          {/* ==================================================
              CALENDAR
          ================================================== */}

          <Route
            path="calendar"
            element={<AdminCalendar />}
          />

          <Route
            path="tasks"
            element={<AdminTasks />}
          />

          <Route
            path="awi-management"
            element={<AWIManagement />}
          />

          <Route
            path="onboarding"
            element={<AdminOnboarding />}
          />

          <Route
            path="lifecycle-onboarding"
            element={<LifecycleOnboarding />}
          />

          <Route
            path="offboarding"
            element={<AdminOffboarding />}
          />

          {/* ==================================================
              LEAVE
          ================================================== */}

          <Route
            path="leave"
            element={<AdminLeave />}
          />

          {/* ==================================================
              OFFER LETTERS / LETTERS
          ================================================== */}

          <Route
            path="offer-letters"
            element={<AdminOfferLetters />}
          />

          <Route
            path="letters"
            element={<LettersHome />}
          />

          <Route
            path="letters/offer"
            element={<OfferLetter />}
          />

          <Route
            path="letters/experience"
            element={<ExperienceLetter />}
          />

          {/* ==================================================
              PAYROLL
          ================================================== */}

          <Route
            path="payroll"
            element={hrBlocked(<AdminPayslip />)}
          />

          {/* ==================================================
              MY PAYSLIP (self-service, incl. HR)
          ================================================== */}

          <Route
            path="my-payslip"
            element={<EmployeePayslip />}
          />

          {/* ==================================================
              NOTIFICATIONS
          ================================================== */}

          <Route
            path="notifications"
            element={hrBlocked(<AdminNotifications />)}
          />

          {/* ==================================================
              PROFILE
          ================================================== */}

          <Route
            path="profile"
            element={hrBlocked(<AdminProfile />)}
          />

          {/* ==================================================
              ACTIVITY LOGS
          ================================================== */}

          <Route
            path="activity-logs"
            element={hrBlocked(<AdminActivityLogs />)}
          />

          {/* ==================================================
              DEPARTMENT
          ================================================== */}

          <Route
            path="department"
            element={<AdminDepartment />}
          />

          {/* ==================================================
              SHIFT MANAGEMENT
          ================================================== */}

          <Route
            path="shifts"
            element={<ShiftManagement />}
          />

          {/* ==================================================
              CRM (all wrapped in InvoiceGate — waits for the SSO
              token exchange to finish before rendering the page,
              fixing the "Invalid token on first load" race)
          ================================================== */}

          <Route
            path="crm/leads"
            element={hrBlocked(<Leads />)}
          />

          <Route
            path="crm/customers"
            element={hrBlocked(<Customers />)}
          />

          <Route
            path="crm/lead-history/:id"
            element={hrBlocked(<LeadProfileHistory />)}
          />

          {/* ==================================================
              INVOICE DASHBOARD
          ================================================== */}
          <Route path="invoice/approvals" element={hrBlocked(<ApprovalRequests />)} />
          <Route path="invoice/discount-approvals" element={hrBlocked(<DiscountApprovals />)} />
          <Route path="invoice/rejected" element={hrBlocked(<RejectedInvoices />)} />

          <Route
            path="invoice/dashboard"
            element={hrBlocked(<InvoiceDashboard />)}
          />

          {/* ==================================================
              INVOICES
          ================================================== */}

          <Route
            path="invoice/invoices"
            element={hrBlocked(<Invoices />)}
          />

          {/* ==================================================
              QUOTES
          ================================================== */}

          <Route
            path="invoice/quotes"
            element={hrBlocked(<Quotes />)}
          />

          {/* ==================================================
              PAYMENTS
          ================================================== */}

          <Route
            path="invoice/payments"
            element={hrBlocked(<Payments />)}
          />



          {/* ==================================================
              EXPENSES
          ================================================== */}

          <Route
            path="invoice/expenses"
            element={hrBlocked(<Expenses />)}
          />

      
          {/* ==================================================
              INVOICE REPORTS
          ================================================== */}

          <Route
            path="invoice/reports"
            element={hrBlocked(<InvoiceReports />)}
          />

          {/* ==================================================
              ITEMS
          ================================================== */}

          <Route
            path="invoice/items"
            element={hrBlocked(<Items />)}
          />

          {/* ==================================================
              INVOICE EMPLOYEES
          ================================================== */}

          <Route
            path="invoice/employees"
            element={<InvoiceEmployees />}
          />

          {/* ==================================================
              COURSES (PHP course finder — invoice backend)
          ================================================== */}

          <Route
            path="courses"
            element={<Courses />}
          />

          {/* ==================================================
              OPS PORTAL
          ================================================== */}

          <Route
            path="ops/*"
            element={isHr ? <HrOpsGate><OpsRoutes /></HrOpsGate> : <OpsRoutes />}
          />

          {/* ==================================================
              PLACEHOLDER ADMIN ROUTES
          ================================================== */}

          {placeholderSlugs.map((slug) => (
            <Route
              key={slug}
              path={slug}
              element={
                <AdminPlaceholder
                  {...placeholderProps}
                />
              }
            />
          ))}

          {/* ==================================================
              CATCH UNKNOWN ADMIN ROUTES
          ================================================== */}

          <Route
            path="*"
            element={
              <AdminPlaceholder
                {...placeholderProps}
              />
            }
          />

        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}

export default AdminRoutes;