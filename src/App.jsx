import { lazy, Suspense, useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { InvoiceAuthProvider } from "./context/InvoiceAuthContext";
import { OpsAuthProvider } from "./context/OpsAuthContext";
import { getStoredUser, getStoredRole, isAuthenticated } from "./utils/auth";

import RequireAuth from "./components/RequireAuth";
import PageLoading from "./components/PageLoading";

// =====================================================
// LAZY IMPORTS
// =====================================================

const DashboardLayout = lazy(
  () => import("./layouts/DashboardLayout")
);

const AdminRoutes = lazy(
  () => import("./pages/admin/AdminRoutes")
);

const EmployeeRoutes = lazy(
  () => import("./pages/employee/EmployeeRoutes")
);

const Login = lazy(
  () => import("./pages/Login")
);

const ManagerRoutes = lazy(
  () => import("./pages/manager/ManagerRoutes")
);

const OperationalManagerRoutes = lazy(
  () => import("./pages/operations/OperationalManagerRoutes")
);

const SubAdminRoutes = lazy(
  () => import("./pages/subadmin/SubAdminRoutes")
);

const OpsRoutes = lazy(() => import("./modules/ops/OpsRoutes"));

const DiscountEmailAction = lazy(
  () => import("./modules/invoice/DiscountEmailAction")
);

// =====================================================
// MOBILE DEVICE CHECK
// =====================================================

function isMobileDevice() {
  const userAgent =
    navigator.userAgent ||
    navigator.vendor ||
    window.opera ||
    "";

  // 1. Normal mobile User-Agent
  const mobileUserAgent =
    /Android|iPhone|iPad|iPod|Windows Phone|IEMobile|Opera Mini|BlackBerry/i.test(
      userAgent
    );

  // 2. Touch device detection
  const touchDevice =
    navigator.maxTouchPoints > 0 ||
    "ontouchstart" in window;

  // 3. Small screen detection
  const smallScreen =
    Math.min(window.screen.width, window.screen.height) <= 900;

  // 4. Coarse pointer
  const coarsePointer =
    window.matchMedia &&
    window.matchMedia("(pointer: coarse)").matches;

  if (mobileUserAgent) {
    return true;
  }

  if (touchDevice && smallScreen && coarsePointer) {
    return true;
  }

  return false;
}

// =====================================================
// MOBILE ACCESS BLOCK SCREEN
// =====================================================

function MobileAccessDenied() {
  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f5f7fa",
        padding: "20px",
        boxSizing: "border-box",
        fontFamily: "Plus Jakarta Sans, Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "450px",
          background: "#ffffff",
          borderRadius: "18px",
          padding: "40px 30px",
          textAlign: "center",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.08)",
          boxSizing: "border-box",
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: "80px",
            height: "80px",
            margin: "0 auto 24px",
            borderRadius: "50%",
            background: "#fff3e6",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "38px",
          }}
        >
          💻
        </div>

        {/* Title */}
        <h1
          style={{
            margin: "0 0 14px",
            fontSize: "24px",
            fontWeight: "700",
            color: "#1f2937",
          }}
        >
          Desktop Access Required
        </h1>

        {/* Message */}
        <p
          style={{
            margin: "0 auto",
            maxWidth: "360px",
            fontSize: "15px",
            lineHeight: "1.7",
            color: "#6b7280",
          }}
        >
          VJC Overseas HRMS can only be accessed
          from a desktop or laptop.
        </p>

        <p
          style={{
            marginTop: "16px",
            marginBottom: "0",
            fontSize: "14px",
            lineHeight: "1.6",
            color: "#9ca3af",
          }}
        >
          Please open this website using a desktop
          computer or laptop to continue.
        </p>
      </div>
    </div>
  );
}

// =====================================================
// ROOT REDIRECT
// =====================================================

function RootRedirect() {
  if (!isAuthenticated()) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  const role = getStoredRole();

  if (role === "OPERATIONAL_MANAGER") {
    return (
      <Navigate
        to="/operations"
        replace
      />
    );
  }

  if (role === "MANAGER") {
    return (
      <Navigate
        to="/manager"
        replace
      />
    );
  }

  if (role === "SUB_ADMIN") {
    return (
      <Navigate
        to="/sub-admin"
        replace
      />
    );
  }

  if (role === "EMPLOYEE") {
    return (
      <Navigate
        to="/employee"
        replace
      />
    );
  }

  return (
    <Navigate
      to="/admin"
      replace
    />
  );
}

// =====================================================
// AUTHENTICATED APP
// =====================================================

function AuthenticatedApp() {
  /*
   * HRMS remains the primary authentication system.
   *
   * invoice_access comes from the HRMS logged-in user.
   *
   * InvoiceAuthProvider will automatically perform:
   *
   * HRMS JWT
   *    ↓
   * HRMS /invoice-sso
   *    ↓
   * SSO token
   *    ↓
   * Invoice /auth/sso
   *    ↓
   * Invoice JWT + permissions
   *
   * The Invoice token must NEVER replace the HRMS token.
   *
   * IMPORTANT FIX: this component mounts once, including on the
   * /login route, BEFORE the user has logged in — at that point
   * getStoredUser() returns nothing, so hasInvoiceAccess would be
   * frozen at `false` forever, since nothing forces this component
   * to re-render after a client-side navigate() following login.
   * Subscribing to useLocation() forces a re-render (and therefore
   * a fresh read of getStoredUser()) on every route change,
   * including the one immediately after login — which is what
   * actually fixes the "works after refresh, not on first login"
   * symptom.
   */

  const location = useLocation();
  const storedUser = getStoredUser();
  const hasInvoiceAccess = storedUser?.invoice_access === true;
  // HRMS only decides whether the person may enter OPS. Their OPS roles are
  // read from OPS itself after sign-in. Keyed by user id so a different person
  // on the same browser always starts with no OPS session.
  const hasOpsAccess = storedUser?.ops_access === true;

  return (
    <InvoiceAuthProvider
      key={location.pathname.split("/")[1]}
      hasInvoiceAccess={hasInvoiceAccess}
    >
      <OpsAuthProvider
        key={storedUser?.id ?? "anonymous"}
        hasOpsAccess={hasOpsAccess}
      >
      <Suspense
        fallback={
          <PageLoading label="Loading HRMS…" />
        }
      >
        <Routes>

          {/* =================================================
              LOGIN
          ================================================= */}

          <Route
            path="/"
            element={<RootRedirect />}
          />

          <Route
            path="/login"
            element={<Login />}
          />

          {/* Public discount approval email action (token link, no login) */}
          <Route
            path="/discount-email-action/:token"
            element={
              <Suspense fallback={<PageLoading />}>
                <DiscountEmailAction />
              </Suspense>
            }
          />

          {/* =================================================
              ADMIN
          ================================================= */}

          <Route
            path="/admin/*"
            element={
              <RequireAuth>
                <DashboardLayout role="admin" />
              </RequireAuth>
            }
          >
            <Route
              path="*"
              element={<AdminRoutes />}
            />
          </Route>

          {/* =================================================
              MANAGER
          ================================================= */}

          <Route
            path="/manager/*"
            element={
              <RequireAuth>
                <DashboardLayout role="manager" />
              </RequireAuth>
            }
          >
            <Route
              path="*"
              element={<ManagerRoutes />}
            />
          </Route>

          {/* =================================================
              OPERATIONAL MANAGER
          ================================================= */}

          <Route
            path="/operations/*"
            element={
              <RequireAuth>
                <DashboardLayout
                  role="operational-manager"
                />
              </RequireAuth>
            }
          >
            <Route
              path="*"
              element={
                <OperationalManagerRoutes />
              }
            />
          </Route>

          {/* =================================================
              EMPLOYEE
          ================================================= */}

          <Route
            path="/employee/*"
            element={
              <RequireAuth>
                <DashboardLayout role="employee" />
              </RequireAuth>
            }
          >
            <Route
              path="*"
              element={<EmployeeRoutes />}
            />
          </Route>

          {/* =================================================
              SUB ADMIN
          ================================================= */}

          <Route
            path="/sub-admin/*"
            element={
              <RequireAuth>
                <DashboardLayout
                  role="sub-admin"
                />
              </RequireAuth>
            }
          >
            <Route
              path="*"
              element={<SubAdminRoutes />}
            />
          </Route>

          {/* =================================================
              SUBADMIN - OLD COMPATIBILITY ROUTE
          ================================================= */}

          <Route
            path="/subadmin/*"
            element={
              <RequireAuth>
                <DashboardLayout
                  role="sub-admin"
                />
              </RequireAuth>
            }
          >
            <Route
              path="*"
              element={<SubAdminRoutes />}
            />
          </Route>

          <Route
            path="/ops/*"
            element={
              <RequireAuth>
                <OpsRoutes />
              </RequireAuth>
            }
          />

          {/* =================================================
              HOME
          ================================================= */}

          <Route
            path="/home"
            element={<RootRedirect />}
          />

          {/* =================================================
              UNKNOWN ROUTES
          ================================================= */}

          <Route
            path="*"
            element={
              <Navigate
                to="/"
                replace
              />
            }
          />

        </Routes>
      </Suspense>
      </OpsAuthProvider>
    </InvoiceAuthProvider>
  );
}

// =====================================================
// MAIN APP
// =====================================================

function App() {
  const [mobileBlocked, setMobileBlocked] =
    useState(false);

  const [checkingDevice, setCheckingDevice] =
    useState(true);

  // ===================================================
  // CHECK DEVICE
  // ===================================================

  useEffect(() => {
    const mobile = isMobileDevice();

    setMobileBlocked(mobile);
    setCheckingDevice(false);
  }, []);

  // ===================================================
  // DEVICE CHECK LOADING
  // ===================================================

  if (checkingDevice) {
    return (
      <PageLoading
        label="Checking device…"
      />
    );
  }

  // ===================================================
  // BLOCK MOBILE DEVICES
  // ===================================================

  if (mobileBlocked) {
    return <MobileAccessDenied />;
  }

  // ===================================================
  // DESKTOP APP
  // ===================================================

  return (
    <div className="hrms-desktop-app">
      <BrowserRouter>
        <AuthenticatedApp />
      </BrowserRouter>
    </div>
  );
}

export default App;