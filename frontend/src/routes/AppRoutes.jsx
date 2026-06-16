// src/routes/AppRoutes.jsx
import { Navigate, Route, Routes } from "react-router-dom";
import Login from "../pages/Login/Login";
import Dashboard from "../pages/Dashboard/Dashboard";
import Drivers from "../pages/Drivers/Drivers";
import Documents from "../pages/Documents/Documents";
import Events from "../pages/Events/Events";
import Alerts from "../pages/Alerts/Alerts";
import Reports from "../pages/Reports/Reports";
import ManagerProfile from "../pages/Profile/ManagerProfile";
import AdminUsers from "../pages/Admin/AdminUsers";
import DriverProfile from "../pages/Driver/DriverProfile";
import DriverDocuments from "../pages/Driver/DriverDocuments";
import DriverNotifications from "../pages/Driver/DriverNotifications";
import DriverEvents from "../pages/Driver/DriverEvents";
import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "../components/ProtectedRoute";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="/login" element={<Login />} />

      {/* Manager */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={["MANAGER"]}>
            <MainLayout>
              <Dashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={["MANAGER"]}>
            <MainLayout>
              <ManagerProfile />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/drivers"
        element={
          <ProtectedRoute allowedRoles={["MANAGER"]}>
            <MainLayout>
              <Drivers />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/documents"
        element={
          <ProtectedRoute allowedRoles={["MANAGER"]}>
            <MainLayout>
              <Documents />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/events"
        element={
          <ProtectedRoute allowedRoles={["MANAGER"]}>
            <MainLayout>
              <Events />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/alerts"
        element={
          <ProtectedRoute allowedRoles={["MANAGER"]}>
            <MainLayout>
              <Alerts />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/reports"
        element={
          <ProtectedRoute allowedRoles={["MANAGER"]}>
            <MainLayout>
              <Reports />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* Admin */}

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <MainLayout>
              <AdminUsers />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* Driver */}
      <Route
        path="/driver/profile"
        element={
          <ProtectedRoute allowedRoles={["DRIVER"]}>
            <MainLayout>
              <DriverProfile />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/documents"
        element={
          <ProtectedRoute allowedRoles={["DRIVER"]}>
            <MainLayout>
              <DriverDocuments />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/notifications"
        element={
          <ProtectedRoute allowedRoles={["DRIVER"]}>
            <MainLayout>
              <DriverNotifications />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/events"
        element={
          <ProtectedRoute allowedRoles={["DRIVER"]}>
            <MainLayout>
              <DriverEvents />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
}

export default AppRoutes;