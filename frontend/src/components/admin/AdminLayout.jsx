import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
    LayoutDashboard, 
    FileText, 
    Users, 
    ShieldAlert, 
    Menu, 
    X, 
    LogOut,
    ChevronLeft
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const AdminLayout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const { logout } = useAuth();
    const navigate = useNavigate();

    const navItems = [
        { path: '/admin/metrics', name: 'Dashboard & Metrics', icon: LayoutDashboard },
        { path: '/admin/documents', name: 'All Documents', icon: FileText },
        { path: '/admin/users', name: 'User Management', icon: Users },
        { path: '/admin/audit-log', name: 'Audit Logs', icon: ShieldAlert },
    ];

    return (
        <div className="flex h-screen bg-[#121212] text-white font-sans overflow-hidden">
            {/* Sidebar */}
            <div 
                className={`${isSidebarOpen ? 'w-64' : 'w-20'} 
                transition-all duration-300 ease-in-out bg-[#1A1A1A] border-r border-[#2A2A2A] flex flex-col`}
            >
                {/* Header */}
                <div className="h-16 flex items-center justify-between px-4 border-b border-[#2A2A2A]">
                    {isSidebarOpen && (
                        <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent truncate">
                            Admin Console
                        </span>
                    )}
                    <button 
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className="p-1.5 rounded-lg hover:bg-[#2A2A2A] transition-colors"
                    >
                        <Menu size={20} className="text-gray-400" />
                    </button>
                </div>

                {/* Nav Links */}
                <div className="flex-1 overflow-y-auto py-6 px-3 space-y-2">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) => `
                                    flex items-center px-3 py-3 rounded-xl transition-all duration-200 group relative
                                    ${isActive 
                                        ? 'bg-blue-500/10 text-blue-400 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] ring-1 ring-blue-500/20' 
                                        : 'text-gray-400 hover:bg-[#2A2A2A] hover:text-gray-200'
                                    }
                                `}
                            >
                                <Icon size={20} className="min-w-[20px]" />
                                {isSidebarOpen && (
                                    <span className="ml-3 font-medium whitespace-nowrap">{item.name}</span>
                                )}
                            </NavLink>
                        );
                    })}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-[#2A2A2A] space-y-2">
                    <button 
                        onClick={() => navigate('/')}
                        className="w-full flex items-center px-3 py-2 text-gray-400 hover:text-gray-200 hover:bg-[#2A2A2A] rounded-xl transition-all"
                    >
                        <ChevronLeft size={20} />
                        {isSidebarOpen && <span className="ml-3 font-medium">Back to App</span>}
                    </button>
                    <button 
                        onClick={logout}
                        className="w-full flex items-center px-3 py-2 text-red-400 hover:bg-red-500/10 rounded-xl transition-all group"
                    >
                        <LogOut size={20} className="group-hover:scale-110 transition-transform" />
                        {isSidebarOpen && <span className="ml-3 font-medium">Sign Out</span>}
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                <main className="flex-1 overflow-y-auto p-8 bg-[#121212]">
                    <div className="max-w-7xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
