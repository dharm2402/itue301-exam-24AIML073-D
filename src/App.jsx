import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import NavBar from "./components/NavBar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import BookAppointmentPage from "./pages/BookAppointmentPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MyAppointmentsPage from "./pages/MyAppointmentsPage.jsx";

const DoctorPanel = lazy(() => import("./pages/DoctorPanel.jsx"));

function HomeRoute() {
  const { token, role } = useAuth();
  if (!token) return <LoginPage />;
  return <Navigate to={role === "doctor" ? "/doctor" : "/book"} replace />;
}

export default function App() {
  return (
    <>
      <NavBar />
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/my-appointments" element={<MyAppointmentsPage />} />
        </Route>
        <Route element={<ProtectedRoute requiredRole="doctor" />}>
          <Route
            path="/doctor"
            element={
              <Suspense fallback={<main className="page-shell"><p className="loading-state" role="status">Loading doctor panel…</p></main>}>
                <DoctorPanel />
              </Suspense>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
