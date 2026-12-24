import {
  Navigate,
  Outlet,
  Route,
  BrowserRouter as Router,
  Routes,
  useLocation,
} from "react-router-dom";
import Layout from "./components/Layout";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { EventProvider } from "./context/EventContext";
import { ToastProvider } from "./context/ToastContext";

// Pages
import CreateQuiz from "./pages/CreateQuiz";
import Dashboard from "./pages/Dashboard";
import LiveQuiz from "./pages/LiveQuiz";
import Login from "./pages/Login";
import QuizResults from "./pages/QuizResults";
import Quizzes from "./pages/Quizzes";
import Teams from "./pages/Teams";

// New Pages (lazy load for better performance)
import { lazy, Suspense } from "react";
const Events = lazy(() => import("./pages/Events"));
const Issues = lazy(() => import("./pages/Issues/index"));
const Submissions = lazy(() => import("./pages/Submissions"));
const Analytics = lazy(() => import("./pages/Analytics"));
const AuditLogs = lazy(() => import("./pages/AuditLogs"));
const Settings = lazy(() => import("./pages/Settings"));
const Admins = lazy(() => import("./pages/Admins"));
const EventDetails = lazy(() => import("./pages/EventDetails"));
const Rounds = lazy(() => import("./pages/Rounds"));

// Loading fallback
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[400px]">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-3 border-border border-t-[rgb(var(--accent-rgb))] rounded-full animate-spin" />
      <span className="text-sm text-muted-foreground">Loading...</span>
    </div>
  </div>
);

// Protected Route Component
const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

// Super Admin Route Component
const SuperAdminRoute = () => {
  const { isAuthenticated, isSuperAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isSuperAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

function AppRoutes() {
  return (
    <Layout>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            {/* Dashboard */}
            <Route path="/" element={<Dashboard />} />

            {/* Event Details */}
            <Route path="/events/:slug" element={<EventDetails />} />

            {/* Events */}
            <Route path="/events" element={<Events />} />

            {/* Teams */}
            <Route path="/teams" element={<Teams />} />

            {/* Quizzes */}
            <Route path="/quizzes" element={<Quizzes />} />
            <Route path="/quizzes/create" element={<CreateQuiz />} />
            <Route path="/quizzes/:id/edit" element={<CreateQuiz />} />
            <Route path="/quizzes/:id/results" element={<QuizResults />} />
            <Route path="/live-quiz" element={<LiveQuiz />} />

            {/* Issues (Round 3) */}
            <Route path="/issues" element={<Issues />} />

            {/* Rounds */}
            <Route path="/rounds" element={<Rounds />} />

            {/* Analytics */}
            <Route path="/analytics" element={<Analytics />} />

            {/* Audit Logs */}
            <Route path="/audit-logs" element={<AuditLogs />} />

            {/* Settings */}
            <Route path="/settings" element={<Settings />} />
          </Route>

          {/* Super Admin Only Routes */}
          <Route element={<SuperAdminRoute />}>
            <Route path="/admins" element={<Admins />} />
            <Route path="/submissions" element={<Submissions />} />
          </Route>

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

function App() {
  return (
    <AuthProvider>
      <EventProvider>
        <ToastProvider>
          <Router>
            <AppRoutes />
          </Router>
        </ToastProvider>
      </EventProvider>
    </AuthProvider>
  );
}

export default App;
