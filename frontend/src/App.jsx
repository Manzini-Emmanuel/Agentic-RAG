import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ChatApp from './pages/ChatApp';
import Login from './pages/Login';
import Register from './pages/Register';
import Ingestion from './pages/Ingestion';

// Admin Components
import AdminLayout from './components/admin/AdminLayout';
import DocumentsAdmin from './pages/admin/DocumentsAdmin';
import UsersAdmin from './pages/admin/UsersAdmin';
import AuditLogAdmin from './pages/admin/AuditLogAdmin';
import MetricsAdmin from './pages/admin/MetricsAdmin';

const ProtectedRoute = ({ children, adminOnly = false }) => {
    const { user, loading } = useAuth();
    
    if (loading) return <div className="h-screen w-full bg-[#191A1A] flex items-center justify-center text-white">Loading...</div>;
    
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
    <AuthProvider>
        <Router>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route 
                    path="/" 
                    element={
                        <ProtectedRoute>
                            <ChatApp />
                        </ProtectedRoute>
                    } 
                />
                
                {/* Legacy Ingestion Route - Keeping for backward compatibility if needed */}
                <Route 
                    path="/ingestion" 
                    element={
                        <ProtectedRoute adminOnly={true}>
                            <Ingestion />
                        </ProtectedRoute>
                    } 
                />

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
                    <Route path="users" element={<UsersAdmin />} />
                    <Route path="audit-log" element={<AuditLogAdmin />} />
                </Route>
            </Routes>
        </Router>
    </AuthProvider>
  );
}

export default App;
