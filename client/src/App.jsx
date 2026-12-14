import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import EndpointsPage from './pages/EndpointsPage';
import AddEndpointPage from './pages/AddEndpointPage';
import EndpointDetailsPage from './pages/EndpointDetailsPage';
import EditEndpointPage from './pages/EditEndpointPage';
import MonitoringHistoryPage from './pages/MonitoringHistoryPage';
import NotFoundPage from './pages/NotFoundPage';

function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner message="Restoring session…" />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/endpoints" element={<EndpointsPage />} />
          <Route path="/endpoints/new" element={<AddEndpointPage />} />
          <Route path="/endpoints/:id" element={<EndpointDetailsPage />} />
          <Route path="/endpoints/:id/edit" element={<EditEndpointPage />} />
          <Route path="/history" element={<MonitoringHistoryPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
