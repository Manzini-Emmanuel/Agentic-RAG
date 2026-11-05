import React, { useState, useEffect } from 'react';
import { 
    Search, 
    Shield, 
    User, 
    CheckCircle, 
    XCircle, 
    Trash2, 
    Clock, 
    ChevronDown, 
    Check, 
    AlertTriangle 
} from 'lucide-react';
import apiClient from '../../api/client';
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";

const UsersAdmin = () => {
    const [users, setUsers] = useState([]);
    const [smes, setSmes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'pending', 'active', 'inactive'
    const [actionMessage, setActionMessage] = useState(null);

    const fetchUsers = async () => {
        try {
            const [response, smeResponse] = await Promise.all([
                apiClient.get('/auth/admin/users/'),
                apiClient.get('/core/smes/'),
            ]);
            setSmes(smeResponse.data);
            const formattedUsers = response.data.map(user => {
                let roleName = 'Staff';
                if (user.role === 'admin' || user.is_superuser) roleName = 'Administrator';
                else if (user.role === 'manager' || user.is_staff) roleName = 'Manager';
                else if (user.role === 'analyst') roleName = 'Analyst';
                else roleName = 'Staff';

                return {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    role: roleName,
                    rawRole: user.role,
                    smeId: user.sme?.id || '',
                    is_active: user.is_active,
                    status: user.is_active ? 'Active' : 'Pending Approval',
                    lastLogin: user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never',
                    dateJoined: user.date_joined ? new Date(user.date_joined).toLocaleDateString() : 'Unknown'
                };
            });
            setUsers(formattedUsers);
            setLoading(false);
        } catch (err) {
            console.error("Failed to fetch users", err);
            setError("Failed to load users from the server.");
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const showNotification = (msg) => {
        setActionMessage(msg);
        setTimeout(() => setActionMessage(null), 4000);
    };

    const handleApprove = async (userId, username) => {
        try {
            await apiClient.patch(`/auth/admin/users/${userId}/`, { is_active: true });
            setUsers(users.map(u => u.id === userId ? { ...u, is_active: true, status: 'Active' } : u));
            showNotification(`Approved ${username}! An approval confirmation email has been sent to their inbox.`);
        } catch (err) {
            console.error('Approval failed:', err);
            alert('Failed to approve user. Please try again.');
        }
    };

    const handleToggleStatus = async (userId, currentActive, username) => {
        try {
            const newStatus = !currentActive;
            await apiClient.patch(`/auth/admin/users/${userId}/`, { is_active: newStatus });
            setUsers(users.map(u => u.id === userId ? { 
                ...u, 
                is_active: newStatus, 
                status: newStatus ? 'Active' : 'Inactive' 
            } : u));
            showNotification(`${username} is now ${newStatus ? 'Active' : 'Deactivated'}.`);
        } catch (err) {
            console.error('Status update failed:', err);
            alert('Failed to update user status.');
        }
    };

    const handleSmeChange = async (userId, smeId, username) => {
        try {
            await apiClient.patch(`/auth/admin/users/${userId}/`, { sme_id: smeId || null });
            setUsers(users.map(u => u.id === userId ? { ...u, smeId } : u));
            const name = smes.find(s => s.id === smeId)?.name;
            showNotification(name ? `${username} now belongs to ${name}.` : `${username} is no longer assigned to a business.`);
        } catch (err) {
            console.error('Business update failed:', err);
            alert(err.response?.data?.detail || 'Failed to update business.');
        }
    };

    const handleRoleChange = async (userId, newRole, username) => {
        try {
            await apiClient.patch(`/auth/admin/users/${userId}/`, { role: newRole });
            setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
            showNotification(`Updated ${username}'s role to ${newRole}.`);
        } catch (err) {
            console.error('Role update failed:', err);
            alert('Failed to update role.');
        }
    };

    const handleDelete = async (userId, username) => {
        if (!window.confirm(`Are you sure you want to delete user "${username}"? This cannot be undone.`)) {
            return;
        }

        try {
            await apiClient.delete(`/auth/admin/users/${userId}/`);
            setUsers(users.filter(u => u.id !== userId));
            showNotification(`Deleted user ${username}.`);
        } catch (err) {
            console.error('Delete failed:', err);
            alert(err.response?.data?.detail || 'Failed to delete user.');
        }
    };

    const filteredUsers = users.filter(user => {
        const matchesSearch = 
            user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.role.toLowerCase().includes(searchQuery.toLowerCase());

        if (!matchesSearch) return false;

        if (statusFilter === 'pending') return !user.is_active;
        if (statusFilter === 'active') return user.is_active;
        return true;
    });

    const pendingCount = users.filter(u => !u.is_active).length;
    const activeCount = users.filter(u => u.is_active).length;

    if (loading) return (
        <div className="flex items-center justify-center h-64" role="status">
            <div className="flex flex-col items-center gap-4">
                <Spinner size="lg" className="text-[#2c7eff]" />
                <div className="flex items-center gap-2 [--radius:1.2rem]">
                    <Badge variant="outline" className="border-[#2c7eff]/30 bg-[#2c7eff]/10 text-white/90 gap-1.5 py-1 px-3">
                        <Spinner data-icon="inline-start" className="text-[#2c7eff]" />
                        Loading user accounts…
                    </Badge>
                </div>
            </div>
        </div>
    );
    if (error) return <div className="text-red-400 p-8">{error}</div>;

    return (
        <div className="space-y-6">
            {/* Header & Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-semibold text-white tracking-tight">User Management & Approvals</h1>
                    <p className="text-gray-400 mt-1">Review registrations, approve new users, and assign system roles.</p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={16} className="text-gray-400" aria-hidden="true" />
                        </div>
                        <input
                            type="text"
                            placeholder="Search name, email, role"
                            aria-label="Search users"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-[#1A1A1A] border border-[#2A2A2A] text-white rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-[#2c7eff]/60 transition-colors placeholder-gray-400 text-sm"
                        />
                    </div>
                </div>
            </div>

            {/* Notification Banner */}
            {actionMessage && (
                <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-sm flex items-center gap-2">
                    <Check size={16} />
                    <span>{actionMessage}</span>
                </div>
            )}

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                    onClick={() => setStatusFilter('all')}
                    className={`bg-[#1A1A1A] border rounded-xl p-5 flex items-center gap-4 text-left transition-all cursor-pointer ${
                        statusFilter === 'all' ? 'border-[#2c7eff] ring-1 ring-[#2c7eff]/20' : 'border-[#2A2A2A] hover:border-gray-700'
                    }`}
                >
                    <div className="p-3 bg-[#2c7eff]/10 text-[#2c7eff] rounded-lg">
                        <User size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-400">Total Users</p>
                        <p className="text-2xl font-bold text-white">{users.length}</p>
                    </div>
                </button>

                <button
                    onClick={() => setStatusFilter('pending')}
                    className={`bg-[#1A1A1A] border rounded-xl p-5 flex items-center gap-4 text-left transition-all cursor-pointer ${
                        statusFilter === 'pending' ? 'border-amber-500 ring-1 ring-amber-500/20' : 'border-[#2A2A2A] hover:border-gray-700'
                    }`}
                >
                    <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg relative">
                        <Clock size={24} />
                        {pendingCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-500 rounded-full" />
                        )}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-gray-400">Pending Approvals</p>
                            {pendingCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300">
                                    Action Required
                                </span>
                            )}
                        </div>
                        <p className="text-2xl font-bold text-amber-400">{pendingCount}</p>
                    </div>
                </button>

                <button
                    onClick={() => setStatusFilter('active')}
                    className={`bg-[#1A1A1A] border rounded-xl p-5 flex items-center gap-4 text-left transition-all cursor-pointer ${
                        statusFilter === 'active' ? 'border-green-500 ring-1 ring-green-500/20' : 'border-[#2A2A2A] hover:border-gray-700'
                    }`}
                >
                    <div className="p-3 bg-green-500/10 text-green-400 rounded-lg">
                        <Shield size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-400">Active Accounts</p>
                        <p className="text-2xl font-bold text-white">{activeCount}</p>
                    </div>
                </button>
            </div>

            {/* Users Table */}
            <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-[#222222] text-gray-400 text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">User</th>
                                <th className="px-6 py-4">Role</th>
                                <th className="px-6 py-4">Business</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Registered</th>
                                <th className="px-6 py-4">Last Login</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A2A2A]">
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center text-gray-400">
                                        No users matching the selected filters.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-[#222222] transition-colors">
                                        {/* User Identity */}
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-full bg-[#2B2D2D] border border-[#3D3F3F] flex items-center justify-center text-white font-semibold uppercase">
                                                    {user.username.charAt(0)}
                                                </div>
                                                <div>
                                                    <div className="font-medium text-gray-200">{user.username}</div>
                                                    <div className="text-gray-400 text-xs">{user.email}</div>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Role Assignment Dropdown */}
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <select
                                                value={user.role}
                                                onChange={(e) => handleRoleChange(user.id, e.target.value, user.username)}
                                                aria-label={`Role for ${user.username}`}
                                                className="bg-[#262626] border border-[#3A3A3A] text-gray-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#2c7eff] cursor-pointer"
                                            >
                                                <option value="Staff">Staff</option>
                                                <option value="Analyst">Analyst</option>
                                                <option value="Manager">Manager</option>
                                                <option value="Administrator">Administrator</option>
                                            </select>
                                        </td>

                                        {/* Business Assignment */}
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <select
                                                value={user.smeId}
                                                onChange={(e) => handleSmeChange(user.id, e.target.value, user.username)}
                                                aria-label={`Business for ${user.username}`}
                                                className="bg-[#262626] border border-[#3A3A3A] text-gray-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#2c7eff] cursor-pointer max-w-[180px]"
                                            >
                                                <option value="">Not assigned</option>
                                                {smes.map((sme) => (
                                                    <option key={sme.id} value={sme.id}>{sme.name}</option>
                                                ))}
                                            </select>
                                        </td>

                                        {/* Status Tag */}
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {user.is_active ? (
                                                <span className="px-3 py-1 rounded-full text-xs font-medium border bg-green-500/10 text-green-400 border-green-500/20 flex items-center gap-1.5 w-fit">
                                                    <CheckCircle size={12} />
                                                    Active
                                                </span>
                                            ) : (
                                                <span className="px-3 py-1 rounded-full text-xs font-medium border bg-amber-500/10 text-amber-400 border-amber-500/20 flex items-center gap-1.5 w-fit">
                                                    <Clock size={12} />
                                                    Pending Approval
                                                </span>
                                            )}
                                        </td>

                                        {/* Date Joined */}
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-400 text-xs">
                                            {user.dateJoined}
                                        </td>

                                        {/* Last Login */}
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-400 text-xs">
                                            {user.lastLogin}
                                        </td>

                                        {/* Action Buttons */}
                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {/* Approve Button for pending users */}
                                                {!user.is_active && (
                                                    <button
                                                        onClick={() => handleApprove(user.id, user.username)}
                                                        className="px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                                                        title="Approve and activate this user"
                                                    >
                                                        <Check size={14} />
                                                        Approve
                                                    </button>
                                                )}

                                                {/* Toggle Active / Deactivate */}
                                                {user.is_active && (
                                                    <button
                                                        onClick={() => handleToggleStatus(user.id, user.is_active, user.username)}
                                                        className="px-2.5 py-1 text-gray-400 hover:text-amber-400 hover:bg-[#2A2A2A] rounded-lg text-xs transition-colors"
                                                        title="Deactivate account"
                                                    >
                                                        Deactivate
                                                    </button>
                                                )}

                                                {/* Delete User */}
                                                <button
                                                    onClick={() => handleDelete(user.id, user.username)}
                                                    className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-[#2A2A2A] rounded-lg transition-colors"
                                                    title="Delete user"
                                                    aria-label={`Delete user ${user.username}`}
                                                >
                                                    <Trash2 size={16} aria-hidden="true" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default UsersAdmin;
