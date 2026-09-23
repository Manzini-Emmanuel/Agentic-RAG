import React, { useState } from 'react';
import { Search, Filter, ShieldAlert, Clock, Terminal } from 'lucide-react';

const AuditLogAdmin = () => {
    const [logs] = useState([
        { id: 1, action: 'User Login', user: 'admin@smerag.com', resource: 'Authentication', ip: '192.168.1.1', timestamp: '2023-11-20 10:45:12', status: 'Success' },
        { id: 2, action: 'Document Upload', user: 'alice.smith@company.com', resource: 'Q3_Financial_Report.pdf', ip: '192.168.1.45', timestamp: '2023-11-20 10:40:05', status: 'Success' },
        { id: 3, action: 'Failed Login Attempt', user: 'unknown', resource: 'Authentication', ip: '203.0.113.42', timestamp: '2023-11-20 09:15:33', status: 'Warning' },
        { id: 4, action: 'User Role Update', user: 'admin@smerag.com', resource: 'User: John Doe', ip: '192.168.1.1', timestamp: '2023-11-19 15:22:10', status: 'Success' },
        { id: 5, action: 'System Error', user: 'system', resource: 'Document Parser', ip: 'localhost', timestamp: '2023-11-19 14:05:00', status: 'Error' },
        { id: 6, action: 'Document Delete', user: 'admin@smerag.com', resource: 'Old_Draft_v1.docx', ip: '192.168.1.1', timestamp: '2023-11-18 11:30:22', status: 'Success' },
    ]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
                        <ShieldAlert className="text-indigo-500" size={32} />
                        Audit Log
                    </h1>
                    <p className="text-gray-400 mt-1">Track all system activities, security events, and user actions.</p>
                </div>
                
                <div className="flex gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={16} className="text-gray-500" />
                        </div>
                        <input
                            type="text"
                            placeholder="Search logs..."
                            className="w-full bg-[#1A1A1A] border border-[#2A2A2A] text-white rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder-gray-500"
                        />
                    </div>
                    <button className="bg-[#1A1A1A] border border-[#2A2A2A] text-gray-300 hover:text-white px-4 py-2 rounded-xl flex items-center gap-2 transition-colors">
                        <Filter size={16} />
                        <span className="hidden sm:inline">Filter</span>
                    </button>
                </div>
            </div>

            <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-300 font-mono">
                        <thead className="bg-[#222222] text-gray-400 text-xs uppercase font-sans font-semibold">
                            <tr>
                                <th className="px-6 py-4">Timestamp</th>
                                <th className="px-6 py-4">Action</th>
                                <th className="px-6 py-4">User</th>
                                <th className="px-6 py-4">Resource</th>
                                <th className="px-6 py-4">IP Address</th>
                                <th className="px-6 py-4 text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A2A2A]">
                            {logs.map((log) => (
                                <tr key={log.id} className="hover:bg-[#222222] transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 flex items-center gap-2">
                                        <Clock size={14} />
                                        {log.timestamp}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-200">{log.action}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-indigo-400">{log.user}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-400 truncate max-w-xs">{log.resource}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">{log.ip}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <span className={`px-2.5 py-1 rounded text-xs font-medium border ${
                                            log.status === 'Success' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                                            log.status === 'Warning' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                                            'bg-red-500/10 text-red-400 border-red-500/20'
                                        }`}>
                                            {log.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="px-6 py-3 border-t border-[#2A2A2A] bg-[#161616] flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                        <Terminal size={14} />
                        <span>System is actively logging events.</span>
                    </div>
                    <button className="text-indigo-400 hover:text-indigo-300 font-medium">Export Logs</button>
                </div>
            </div>
        </div>
    );
};

export default AuditLogAdmin;
