import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ChatApp from './pages/ChatApp';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Ingestion from './pages/Ingestion';
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";

// Admin Components
import AdminLayout from './components/admin/AdminLayout';
import DocumentsAdmin from './pages/admin/DocumentsAdmin';
import UsersAdmin from './pages/admin/UsersAdmin';
import BusinessesAdmin from './pages/admin/BusinessesAdmin';
import AuditLogAdmin from './pages/admin/AuditLogAdmin';
import MetricsAdmin from './pages/admin/MetricsAdmin';

const ProtectedRoute = ({ children, adminOnly = false }) => {
    const { user, loading } = useAuth();
    
    if (loading) return (
        <div className="h-screen w-full flex flex-col items-center justify-center gap-4" role="status"
             style={{ background: 'var(--bg)', color: 'var(--text-primary)' }}>
            <Spinner size="xl" className="text-[#2c7eff]" />
            <div className="flex items-center gap-2 [--radius:1.2rem]">
                <Badge variant="outline" className="border-[#2c7eff]/30 bg-[#2c7eff]/10 text-white/90 gap-1.5 py-1.5 px-4">
                    <Spinner data-icon="inline-start" className="text-[#2c7eff]" />
                    Authenticating session...
                </Badge>
            </div>
        </div>
    );
    
    if (!user) {
        return <Navigate to="/login" />;
    }

    if (adminOnly && !user.is_staff && !user.is_superuser) {
        return <Navigate to="/" />; // Redirect non-admins to home
    }

    return children;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route 
                    path="/" 
                    element={
                        <ProtectedRoute>
                            <ChatApp />
                        </ProtectedRoute>
                    } 
                />
                
                {/* Legacy route, kept so old links still work */}
                <Route path="/ingestion" element={<Navigate to="/admin/upload" replace />} />

                {/* New Admin Dashboard Routes */}
                <Route 
                    path="/admin" 
                    element={
                        <ProtectedRoute adminOnly={true}>
                            <AdminLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<Navigate to="/admin/metrics" replace />} />
                    <Route path="metrics" element={<MetricsAdmin />} />
                    <Route path="documents" element={<DocumentsAdmin />} />
                    <Route path="upload" element={<Ingestion />} />
                    <Route path="businesses" element={<BusinessesAdmin />} />
                    <Route path="users" element={<UsersAdmin />} />
                    <Route path="audit-log" element={<AuditLogAdmin />} />
                </Route>
            </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
