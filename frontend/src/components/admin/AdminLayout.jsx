import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    FileText,
    Upload,
    Building2,
    Users,
    ShieldAlert,
    Menu,
    LogOut,
    ChevronLeft
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../ThemeToggle';

const NAV_ITEMS = [
    { path: '/admin/metrics', name: 'Dashboard & Metrics', icon: LayoutDashboard },
    { path: '/admin/documents', name: 'All Documents', icon: FileText },
    { path: '/admin/upload', name: 'Upload Documents', icon: Upload },
    { path: '/admin/businesses', name: 'Businesses', icon: Building2 },
    { path: '/admin/users', name: 'User Management', icon: Users },
    { path: '/admin/audit-log', name: 'Audit Logs', icon: ShieldAlert },
];

// Label text for a nav control: visible when the sidebar is expanded, read aloud when collapsed.
const NavLabel = ({ open, children }) =>
    open ? (
        <span className="ml-3 font-medium whitespace-nowrap">{children}</span>
    ) : (
        <span className="sr-only">{children}</span>
    );

const AdminLayout = () => {
    // Start collapsed on small screens so the page content keeps its width.
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
    const { logout } = useAuth();
    const navigate = useNavigate();

    return (
        <div className="flex h-dvh font-sans overflow-hidden" style={{ background: 'var(--bg)', color: 'var(--text-primary)' }}>
            <aside
                className={`${isSidebarOpen ? 'w-64' : 'w-16 sm:w-20'} shrink-0
                transition-[width] duration-300 ease-in-out flex flex-col border-r`}
                style={{ background: 'var(--sidebar)', borderColor: 'var(--border)' }}
            >
                <div className="h-16 flex items-center justify-between px-3 sm:px-4 border-b" style={{ borderColor: 'var(--border)' }}>
                    {isSidebarOpen && (
                        <span className="text-xl font-semibold truncate">
                            Admin Console
                        </span>
                    )}
                    <button
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        aria-label={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                        aria-expanded={isSidebarOpen}
                        className="p-2.5 rounded-lg transition-colors cursor-pointer mx-auto"
                        style={{ color: 'var(--text-muted)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                        <Menu size={20} aria-hidden="true" />
                    </button>
                </div>

                <nav aria-label="Admin" className="flex-1 overflow-y-auto py-6 px-2 sm:px-3 space-y-2">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                title={isSidebarOpen ? undefined : item.name}
                                className={({ isActive }) => `
                                    flex items-center px-3 py-3 min-h-11 rounded-xl transition-colors duration-200
                                    ${isSidebarOpen ? '' : 'justify-center'}
                                    ${isActive
                                        ? 'bg-[#2c7eff]/10 text-[#2c7eff] ring-1 ring-[#2c7eff]/30'
                                        : ''
                                    }
                                `}
                                style={({ isActive }) => isActive ? {} : { color: 'var(--text-muted)' }}
                                onMouseEnter={e => { if (!e.currentTarget.className.includes('ring-1')) e.currentTarget.style.background = 'var(--surface-hover)'; }}
                                onMouseLeave={e => { if (!e.currentTarget.className.includes('ring-1')) e.currentTarget.style.background = 'transparent'; }}
                            >
                                <Icon size={20} className="min-w-[20px]" aria-hidden="true" />
                                <NavLabel open={isSidebarOpen}>{item.name}</NavLabel>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="p-2 sm:p-4 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
                    <ThemeToggle className={`w-full ${isSidebarOpen ? '' : 'justify-center px-2'}`} />
                    <button
                        onClick={() => navigate('/')}
                        title={isSidebarOpen ? undefined : 'Back to App'}
                        className={`w-full flex items-center px-3 py-2 min-h-11 rounded-xl transition-colors cursor-pointer ${isSidebarOpen ? '' : 'justify-center'}`}
                        style={{ color: 'var(--text-muted)' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
                    >
                        <ChevronLeft size={20} aria-hidden="true" />
                        <NavLabel open={isSidebarOpen}>Back to App</NavLabel>
                    </button>
                    <button
                        onClick={logout}
                        title={isSidebarOpen ? undefined : 'Sign Out'}
                        className={`w-full flex items-center px-3 py-2 min-h-11 text-red-400 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer ${isSidebarOpen ? '' : 'justify-center'}`}
                    >
                        <LogOut size={20} aria-hidden="true" />
                        <NavLabel open={isSidebarOpen}>Sign Out</NavLabel>
                    </button>
                </div>
            </aside>

            <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8" style={{ background: 'var(--bg)' }}>
                    <div className="max-w-7xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
