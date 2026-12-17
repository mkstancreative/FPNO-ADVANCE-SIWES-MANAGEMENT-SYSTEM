import "./App.css";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import { BANK_DETAILS_PATH } from "./routes/roleHome";
import { Suspense, lazy } from "react";
import Login from "./pages/Login/Login";
import Register from "./pages/Register/Register";
import PublicAvailableCompanies from "./pages/Login/PublicAvailableCompanies";
import ResetPassword from "./components/auth/ResetPassword";
import ProtectedRoute from "./routes/ProtectedRoute";
import AuthProvider from "./context/AuthProvider";
import { ModalProvider } from "./context/ModalProvider";
import {
  NotificationsProvider,
  InternshipProvider,
  InstitutionProvider,
} from "./context";
import { NotificationPopupContainer } from "./components/ui/NotificationPopup";
import ChangePassword from "./components/shared/forms/ChangePassword";
import SiteMeta from "./components/layout/SiteMeta";
import { useAuth } from "./context/useAuth";

import ErrorBoundary from "./components/ui/ErrorBoundary/ErrorBoundary";

// Lazy-load role layouts so each bundle stays small
const AdminLayout = lazy(() => import("./layout/AdminLayout"));
const StudentLayout = lazy(() => import("./layout/StudentLayout"));
const SupervisorLayout = lazy(() => import("./layout/SuperVisorLayout"));
const SupervisorReview = lazy(
  () => import("./pages/IndustrySupervisor/SupervisorReview"),
);
const SupervisorEvaluate = lazy(
  () => import("./pages/IndustrySupervisor/SupervisorEvaluate"),
);
const VerifyCertificate = lazy(
  () => import("./pages/Students/VerifyCertificate/VerifyCertificate"),
);
const BankDetailsPage = lazy(
  () => import("./pages/Students/BankDetails/BankDetailsPage"),
);
const NotFound = lazy(() => import("./pages/NotFound/NotFound"));

const GlobalAuthModals = () => {
  const { user, setAuth, refreshUser } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <ChangePassword
      isOpen={!!user.mustChangePassword}
      onSuccess={async () => {
        setAuth({ ...user, mustChangePassword: false });
        // Now bankDetailsRequired is meaningful for a brand-new student.
        const fresh = await refreshUser();
        if (fresh?.role === "student" && fresh.bankDetailsRequired) {
          navigate(BANK_DETAILS_PATH, { replace: true });
        }
      }}
    />
  );
};

const PageLoader = () => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "100vh",
      background: "var(--color-bg-primary)",
      color: "var(--color-accent)",
      gap: 10,
      fontSize: 14,
      fontFamily: "var(--font-sans, system-ui)",
    }}
  >
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      style={{ animation: "spin 1s linear infinite" }}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="60"
        strokeDashoffset="20"
        strokeLinecap="round"
      />
    </svg>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    Loading…
  </div>
);

function App() {
  return (
    <Router>
      <InstitutionProvider fallback={<PageLoader />}>
      <AuthProvider>
        <SiteMeta />
        <GlobalAuthModals />
        <InternshipProvider>
          <NotificationsProvider>
            <NotificationPopupContainer />
            <ModalProvider>
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {/* ── Public ───────────────────────────────────────────── */}
                    <Route path="/" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route
                      path="/companies"
                      element={<PublicAvailableCompanies />}
                    />
                    <Route
                      path="/reset-password/:token"
                      element={<ResetPassword />}
                    />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route
                      path="/certificates/verify/*"
                      element={<VerifyCertificate />}
                    />
                    <Route
                      path="/supervisors/review/:token"
                      element={<SupervisorReview />}
                    />
                    <Route
                      path="/supervisors/review"
                      element={<SupervisorReview />}
                    />
                    <Route
                      path="/evaluations/industrial/:token"
                      element={<SupervisorEvaluate />}
                    />
                    <Route
                      path="/evaluations/industrial"
                      element={<SupervisorEvaluate />}
                    />

                    {/* ── Admin + Coordinator ──────────────────────────────── */}
                    <Route
                      element={
                        <ProtectedRoute
                          allowedRoles={["super_admin", "admin", "coordinator"]}
                        />
                      }
                    >
                      <Route path="/admin/*" element={<AdminLayout />} />
                    </Route>

                    {/* Anything still pointing at the old coordinator home. */}
                    <Route
                      path="/coordinator/*"
                      element={<Navigate to="/admin/dashboard" replace />}
                    />

                    {/* ── Student bank-details gate ─────────────────────────── */}
                    <Route
                      element={
                        <ProtectedRoute
                          allowedRoles={["student"]}
                          allowWhileBankGated
                        />
                      }
                    >
                      <Route
                        path="/bank-details"
                        element={<BankDetailsPage />}
                      />
                    </Route>

                    {/* ── Student ──────────────────────────────────────────── */}
                    <Route
                      element={<ProtectedRoute allowedRoles={["student"]} />}
                    >
                      <Route path="/student/*" element={<StudentLayout />} />
                    </Route>

                    {/* ── Supervisor ───────────────────────────────────────── */}
                    <Route
                      element={
                        <ProtectedRoute allowedRoles={["school_supervisor"]} />
                      }
                    >
                      <Route
                        path="/supervisor/*"
                        element={<SupervisorLayout />}
                      />
                    </Route>

                    {/* ── Catch-all ────────────────────────────────────────── */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </ErrorBoundary>
            </ModalProvider>
          </NotificationsProvider>
        </InternshipProvider>
      </AuthProvider>
      </InstitutionProvider>
    </Router>
  );
}

export default App;
