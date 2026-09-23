import React, { useState, useEffect } from 'react';
import { Search, UserPlus, Shield, User, MoreVertical, Edit2, Trash2 } from 'lucide-react';
import apiClient from '../../api/client';

const UsersAdmin = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const response = await apiClient.get('/auth/admin/users/');
                // Map the backend data to the frontend structure
                const formattedUsers = response.data.map(user => ({
                    id: user.id,
                    name: user.username,
                    email: user.email,
                    role: user.is_superuser ? 'Administrator' : (user.is_staff ? 'Manager' : 'Staff'),
                    status: user.is_active ? 'Active' : 'Inactive',
                    lastLogin: user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'
                }));
                setUsers(formattedUsers);
                setLoading(false);
            } catch (err) {
                console.error("Failed to fetch users", err);
                setError("Failed to load users from the server.");
                setLoading(false);
            }
        };

        fetchUsers();
    }, []);

    if (loading) return <div className="text-white p-8">Loading users...</div>;
    if (error) return <div className="text-red-400 p-8">{error}</div>;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">User Management</h1>
                    <p className="text-gray-400 mt-1">Manage system access, roles, and user accounts.</p>
                </div>
                
                <div className="flex gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={16} className="text-gray-500" />
                        </div>
                        <input
                            type="text"
                            placeholder="Search users..."
                            className="w-full bg-[#1A1A1A] border border-[#2A2A2A] text-white rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder-gray-500"
                        />
                    </div>
                    <button className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl flex items-center gap-2 transition-colors shadow-lg shadow-blue-500/20">
                        <UserPlus size={16} />
                        <span className="hidden sm:inline">Add User</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl p-5 flex items-center gap-4">
                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg">
                        <User size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-400">Total Users</p>
                        <p className="text-2xl font-bold text-white">1,248</p>
                    </div>
                </div>
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl p-5 flex items-center gap-4">
                    <div className="p-3 bg-green-500/10 text-green-400 rounded-lg">
                        <Shield size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-400">Active Admins</p>
                        <p className="text-2xl font-bold text-white">12</p>
                    </div>
                </div>
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl p-5 flex items-center gap-4">
                    <div className="p-3 bg-red-500/10 text-red-400 rounded-lg">
                        <User size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-400">Inactive Users</p>
                        <p className="text-2xl font-bold text-white">45</p>
                    </div>
                </div>
            </div>

            <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-[#222222] text-gray-400 text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">User</th>
                                <th className="px-6 py-4">Role</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Last Login</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A2A2A]">
                            {users.map((user) => (
                                <tr key={user.id} className="hover:bg-[#222222] transition-colors group">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-gray-700 to-gray-600 flex items-center justify-center text-white font-bold uppercase">
                                                {user.name.charAt(0)}
                                            </div>
                                            <div>
                                                <div className="font-medium text-gray-200">{user.name}</div>
                                                <div className="text-gray-500 text-xs">{user.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-1.5">
                                            {user.role === 'Administrator' && <Shield size={14} className="text-blue-400" />}
                                            <span className="text-gray-300">{user.role}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                                            user.status === 'Active' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                                            'bg-gray-500/10 text-gray-400 border-gray-500/20'
                                        }`}>
                                            {user.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-400">{user.lastLogin}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-[#2A2A2A] rounded-md transition-colors" title="Edit">
                                                <Edit2 size={16} />
                                            </button>
                                            <button className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-[#2A2A2A] rounded-md transition-colors" title="Delete">
                                                <Trash2 size={16} />
                                            </button>
                                            <button className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-[#2A2A2A] rounded-md transition-colors" title="More">
                                                <MoreVertical size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default UsersAdmin;
