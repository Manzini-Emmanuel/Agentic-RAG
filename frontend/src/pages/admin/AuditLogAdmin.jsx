import React, { useState, useEffect } from 'react';
import { Search, ShieldAlert, Clock, Terminal, RefreshCw, AlertCircle, Database, FileUp, MessageSquare } from 'lucide-react';
import apiClient from '../../api/client';
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";

const intentBadgeStyle = {
    sql: 'bg-[#2c7eff]/15 text-[#2c7eff] border-[#2c7eff]/30',
    rag: 'bg-[#5ba0ff]/15 text-[#5ba0ff] border-[#5ba0ff]/30',
    hybrid: 'bg-[#8ec5ff]/15 text-[#8ec5ff] border-[#8ec5ff]/30',
    clarify: 'bg-white/5 text-gray-400 border-white/10',
};

const statusStyle = {
    Success: 'bg-green-500/10 text-green-400 border-green-500/20',
    Warning: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    Error: 'bg-red-500/10 text-red-400 border-red-500/20',
};

const ActionIcon = ({ action }) => {
    if (action === 'Document Upload') return <FileUp size={14} className="text-[#2c7eff] flex-shrink-0" />;
    if (action.startsWith('Agent Query')) return <MessageSquare size={14} className="text-[#2c7eff] flex-shrink-0" />;
    return <Database size={14} className="text-gray-400 flex-shrink-0" />;
};

const AuditLogAdmin = () => {
    const [logs, setLogs] = useState([]);
    const [filteredLogs, setFilteredLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('All');
    const [lastRefresh, setLastRefresh] = useState(null);

    const fetchLogs = async () => {
        setLoading(true);
        setError(null);
        try {
            const resp = await apiClient.get('/core/audit-logs/');
            setLogs(resp.data);
            setFilteredLogs(resp.data);
            setLastRefresh(new Date().toLocaleTimeString());
        } catch (err) {
            console.error('Audit log fetch failed:', err);
            setError('Failed to load audit logs. Ensure the backend is running.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchLogs(); }, []);

    // Filter when search or status filter changes
    useEffect(() => {
        let result = logs;
        if (filterStatus !== 'All') {
            result = result.filter(l => l.status === filterStatus);
        }
        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter(l =>
                l.action.toLowerCase().includes(q) ||
                l.user.toLowerCase().includes(q) ||
                l.resource.toLowerCase().includes(q) ||
                (l.intent && l.intent.toLowerCase().includes(q))
            );
        }
        setFilteredLogs(result);
    }, [search, filterStatus, logs]);

    const statuses = ['All', 'Success', 'Warning', 'Error'];
    const counts = {
        All: logs.length,
        Success: logs.filter(l => l.status === 'Success').length,
        Warning: logs.filter(l => l.status === 'Warning').length,
        Error: logs.filter(l => l.status === 'Error').length,
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-semibold text-white tracking-tight flex items-center gap-3">
                        <ShieldAlert className="text-[#2c7eff]" size={32} aria-hidden="true" />
                        Audit Log
                    </h1>
                    <p className="text-gray-400 mt-1">
                        Real system events — query executions and document uploads.
                    </p>
                </div>
                <button
                    onClick={fetchLogs}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1A1A1A] border border-[#2A2A2A] text-gray-300 hover:text-white rounded-xl transition-colors text-sm"
                >
                    <RefreshCw size={14} />
                    Refresh
                    {lastRefresh && <span className="text-gray-400 text-xs ml-1">({lastRefresh})</span>}
                </button>
            </div>

            {/* Status filter tabs + search */}
            <div className="flex flex-col sm:flex-row gap-3">
                {/* Status tabs */}
                <div className="flex gap-1 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl p-1">
                    {statuses.map(s => (
                        <button
                            key={s}
                            onClick={() => setFilterStatus(s)}
                            aria-pressed={filterStatus === s}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                filterStatus === s
                                    ? 'bg-[#2B2D2D] text-white'
                                    : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            {s} <span className="text-gray-400 ml-1">({counts[s]})</span>
                        </button>
                    ))}
                </div>
                {/* Search */}
                <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search size={15} className="text-gray-400" aria-hidden="true" />
                    </div>
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search by action, user, resource, or intent…"
                        aria-label="Search audit events"
                        className="w-full bg-[#1A1A1A] border border-[#2A2A2A] text-white rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-[#2c7eff]/60 transition-colors placeholder-gray-400 text-sm"
                    />
                </div>
            </div>

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center h-48" role="status">
                    <div className="flex flex-col items-center gap-4">
                        <Spinner size="lg" className="text-[#2c7eff]" />
                        <div className="flex items-center gap-2 [--radius:1.2rem]">
                            <Badge variant="outline" className="border-[#2c7eff]/30 bg-[#2c7eff]/10 text-white/90 gap-1.5 py-1 px-3">
                                <Spinner data-icon="inline-start" className="text-[#2c7eff]" />
                                Loading audit events…
                            </Badge>
                        </div>
                    </div>
                </div>
            ) : error ? (
                <div className="flex items-center justify-center h-48">
                    <div className="flex flex-col items-center gap-3 text-center">
                        <AlertCircle size={28} className="text-red-400" />
                        <span className="text-red-400 text-sm">{error}</span>
                        <button onClick={fetchLogs} className="mt-2 px-4 py-2 bg-[#2A2A2A] text-gray-300 rounded-xl hover:bg-[#333] transition-colors text-sm">Retry</button>
                    </div>
                </div>
            ) : (
                <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] overflow-hidden shadow-xl">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-300 font-mono">
                            <thead className="bg-[#222222] text-gray-400 text-xs uppercase font-sans font-semibold">
                                <tr>
                                    <th className="px-5 py-4">Timestamp</th>
                                    <th className="px-5 py-4">Action</th>
                                    <th className="px-5 py-4">Tenant / User</th>
                                    <th className="px-5 py-4">Resource / Query</th>
                                    <th className="px-5 py-4">Latency</th>
                                    <th className="px-5 py-4 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2A2A2A]">
                                {filteredLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-5 py-12 text-center text-gray-400 font-sans">
                                            No events match your filters.
                                        </td>
                                    </tr>
                                ) : filteredLogs.map((log) => (
                                    <tr key={log.id} className="hover:bg-[#222222] transition-colors">
                                        <td className="px-5 py-3.5 whitespace-nowrap text-gray-400 text-xs">
                                            <div className="flex items-center gap-1.5">
                                                <Clock size={12} aria-hidden="true" />
                                                {log.timestamp}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 whitespace-nowrap">
                                            <div className="flex items-center gap-2 font-sans">
                                                <ActionIcon action={log.action} />
                                                <span className="text-gray-200 text-xs">{log.action}</span>
                                                {log.intent && (
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium border font-sans ${intentBadgeStyle[log.intent] || ''}`}>
                                                        {log.intent.toUpperCase()}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 whitespace-nowrap text-[#2c7eff] text-xs font-sans">{log.user}</td>
                                        <td className="px-5 py-3.5 text-gray-400 text-xs max-w-xs truncate font-sans" title={log.resource}>
                                            {log.resource}
                                        </td>
                                        <td className="px-5 py-3.5 whitespace-nowrap text-gray-400 text-xs">
                                            {log.latency_ms !== null && log.latency_ms !== undefined
                                                ? `${log.latency_ms.toLocaleString()}ms`
                                                : '—'}
                                        </td>
                                        <td className="px-5 py-3.5 whitespace-nowrap text-right">
                                            <span className={`px-2.5 py-1 rounded text-[10px] font-medium border font-sans ${statusStyle[log.status] || ''}`}>
                                                {log.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="px-5 py-3 border-t border-[#2A2A2A] bg-[#161616] flex items-center justify-between text-xs text-gray-400 font-sans">
                        <div className="flex items-center gap-2">
                            <Terminal size={13} />
                            <span>Showing {filteredLogs.length} of {logs.length} events.</span>
                        </div>
                        <span className="text-gray-400">Real-time from QueryLog &amp; Document models</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AuditLogAdmin;
