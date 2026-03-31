import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { Toaster } from 'react-hot-toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import NotFound from './pages/NotFound';

// Admin Components
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/Dashboard';
import Users from './pages/admin/Users';
import SignupRequests from './pages/admin/SignupRequests';
import Connections from './pages/admin/Connections';
import RagDocuments from './pages/admin/RagDocuments';

// Patient Components
import PatientLayout from './pages/patient/PatientLayout';
import PatientDashboard from './pages/patient/Dashboard';
import Vitals from './pages/patient/Vitals';
import Consultants from './pages/patient/Consultants';
import PatientChat from './pages/patient/Chat';
import Bot from './pages/patient/Bot';

// Consultant Components
import ConsultantLayout from './pages/consultant/ConsultantLayout';
import ConsultantDashboard from './pages/consultant/Dashboard';
import Requests from './pages/consultant/Requests';
import Patients from './pages/consultant/Patients';
import PatientDetail from './pages/consultant/PatientDetail';
import ConsultantChat from './pages/consultant/Chat';

// Protected Route Wrapper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, accessToken } = useAuthStore();
  
  if (!accessToken || !user) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }
  
  return children;
};

function App() {
  const { user, accessToken } = useAuthStore();

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster 
          position="top-right"
          toastOptions={{
            style: {
              background: 'rgba(15,23,42,0.9)',
              color: '#f1f5f9',
              border: '1px solid rgba(255,255,255,0.1)',
              backdropFilter: 'blur(20px)',
              borderRadius: '12px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#0f172a' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#0f172a' } },
          }}
        />
        <div className="w-full min-h-screen">
          <Routes>
            {/* Public Routes */}
            <Route 
              path="/" 
              element={
                accessToken && user ? (
                  <Navigate to={`/${user.role}/dashboard`} replace />
                ) : (
                  <Navigate to="/login" replace />
                )
              } 
            />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            
            {/* Patient Routes */}
            <Route 
              path="/patient" 
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <PatientLayout />
                </ProtectedRoute>
              } 
            >
              <Route path="dashboard" element={<PatientDashboard />} />
              <Route path="vitals" element={<Vitals />} />
              <Route path="consultants" element={<Consultants />} />
              <Route path="chat" element={<PatientChat />} />
              <Route path="chat/:connectionId" element={<PatientChat />} />
              <Route path="bot" element={<Bot />} />
            </Route>
            
            {/* Consultant Routes */}
            <Route 
              path="/consultant" 
              element={
                <ProtectedRoute allowedRoles={['consultant']}>
                  <ConsultantLayout />
                </ProtectedRoute>
              } 
            >
              <Route path="dashboard" element={<ConsultantDashboard />} />
              <Route path="requests" element={<Requests />} />
              <Route path="patients" element={<Patients />} />
              <Route path="patients/:id" element={<PatientDetail />} />
              <Route path="chat" element={<ConsultantChat />} />
              <Route path="chat/:connectionId" element={<ConsultantChat />} />
            </Route>
            
            {/* Admin Routes */}
            <Route 
              path="/admin" 
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              } 
            >
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<Users />} />
              <Route path="signup-requests" element={<SignupRequests />} />
              <Route path="connections" element={<Connections />} />
              <Route path="rag-documents" element={<RagDocuments />} />
            </Route>

            {/* 404 Catch-All */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
