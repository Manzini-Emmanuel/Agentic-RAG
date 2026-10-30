import React, { useState, useEffect } from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area, BarChart, Bar, Legend, PieChart, Pie, Cell
} from 'recharts';
import { 
    Activity, 
    Zap, 
    FileText, 
    BrainCircuit, 
    RefreshCw, 
    AlertCircle, 
    ShieldCheck, 
    Target, 
    CheckCircle2, 
    Sparkles, 
    ChevronDown, 
    ChevronUp,
    Play
} from 'lucide-react';
import apiClient from '../../api/client';

// ── Intent colour map ──────────────────────────────────────────────────
const INTENT_COLORS = {
    sql: '#3b82f6',
    rag: '#a855f7',
    hybrid: '#10b981',
    clarify: '#f59e0b',
};

const StatCard = ({ icon: Icon, iconColor, bgColor, label, value, sub, subColor }) => (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-5 shadow-lg relative overflow-hidden group">
        <div className={`absolute top-3 right-3 p-3 ${bgColor} opacity-10 group-hover:opacity-20 transition-opacity rounded-xl`}>
            <Icon size={40} />
        </div>
        <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 ${bgColor} ${iconColor} rounded-lg`}>
                <Icon size={20} />
            </div>
            <h3 className="text-gray-400 font-medium text-sm">{label}</h3>
        </div>
        <div className="text-3xl font-bold text-white">{value}</div>
        {sub && (
            <div className={`text-sm mt-2 flex items-center gap-1 ${subColor || 'text-gray-500'}`}>
                {sub}
            </div>
        )}
    </div>
);

const TriadCard = ({ title, score, description, icon: Icon, color, barColor }) => (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-5 shadow-lg flex flex-col justify-between">
        <div>
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-lg ${color} bg-white/5`}>
                        <Icon size={18} />
                    </div>
                    <span className="text-xs uppercase font-semibold tracking-wider text-gray-400">{title}</span>
                </div>
                <span className="text-2xl font-bold text-white">{score !== undefined ? `${score}%` : 'N/A'}</span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">{description}</p>
        </div>
        <div>
            <div className="w-full bg-[#262626] rounded-full h-2 overflow-hidden">
                <div 
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`} 
                    style={{ width: `${Math.min(100, score || 0)}%` }} 
                />
            </div>
        </div>
    </div>
);

const MetricsAdmin = () => {
    const [metrics, setMetrics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [runningEval, setRunningEval] = useState(false);
    const [showBreakdown, setShowBreakdown] = useState(false);
    const [error, setError] = useState(null);
    const [lastRefresh, setLastRefresh] = useState(null);

    const fetchMetrics = async () => {
        setLoading(true);
        setError(null);
        try {
            const resp = await apiClient.get('/core/metrics/');
            setMetrics(resp.data);
            setLastRefresh(new Date().toLocaleTimeString());
        } catch (err) {
            console.error('Metrics fetch failed:', err);
            setError('Failed to load metrics. Ensure the backend is running.');
        } finally {
            setLoading(false);
        }
    };

    const runBenchmark = async () => {
        setRunningEval(true);
        try {
            const resp = await apiClient.post('/core/evals/run/');
            setMetrics(prev => ({
                ...prev,
                latest_eval: resp.data
            }));
            alert(`Evaluation Complete! Overall Triad Score: ${resp.data.overall_score}%`);
        } catch (err) {
            console.error('Benchmark execution failed:', err);
            alert('Evaluation failed. Ensure the LLM provider is running.');
        } finally {
            setRunningEval(false);
        }
    };

    useEffect(() => { fetchMetrics(); }, []);

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3">
                <RefreshCw size={32} className="text-purple-400 animate-spin" />
                <span className="text-gray-400">Loading real metrics…</span>
            </div>
        </div>
    );

    if (error) return (
        <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3 text-center">
                <AlertCircle size={32} className="text-red-400" />
                <span className="text-red-400 font-medium">{error}</span>
                <button onClick={fetchMetrics} className="mt-2 px-4 py-2 bg-[#2A2A2A] text-gray-300 rounded-xl hover:bg-[#333] transition-colors text-sm">
                    Retry
                </button>
            </div>
        </div>
    );

    const {
        total_queries,
        queries_trend,
        avg_response_time_ms,
        response_trend_ms,
        total_documents,
        total_smes,
        intent_breakdown,
        daily_query_volume,
        daily_latency,
        daily_accuracy,
        latest_eval
    } = metrics;

    const intentPieData = Object.entries(intent_breakdown || {}).map(([key, val]) => ({
        name: key.toUpperCase(),
        value: val,
        color: INTENT_COLORS[key] || '#6b7280',
    }));

    const latencyPositive = response_trend_ms <= 0;
    const latencyTrendStr = response_trend_ms === 0
        ? 'No change this week'
        : `${Math.abs(response_trend_ms)}ms ${response_trend_ms < 0 ? '↓ faster' : '↑ slower'} this week`;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">System Performance &amp; Evaluation</h1>
                    <p className="text-gray-400 mt-1">
                        Live metrics and Atlan / Ragas RAG Triad benchmark results.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={runBenchmark}
                        disabled={runningEval}
                        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl shadow-md transition-all text-sm font-medium disabled:opacity-50 cursor-pointer"
                    >
                        {runningEval ? (
                            <>
                                <RefreshCw size={14} className="animate-spin" />
                                Running Benchmark...
                            </>
                        ) : (
                            <>
                                <Play size={14} className="fill-white" />
                                Run RAG Evaluation
                            </>
                        )}
                    </button>
                    <button
                        onClick={fetchMetrics}
                        className="flex items-center gap-2 px-4 py-2 bg-[#1A1A1A] border border-[#2A2A2A] text-gray-300 hover:text-white rounded-xl transition-colors text-sm cursor-pointer"
                    >
                        <RefreshCw size={14} />
                        Refresh
                        {lastRefresh && <span className="text-gray-600 text-xs ml-1">({lastRefresh})</span>}
                    </button>
                </div>
            </div>

            {/* ATLAN RAG TRIAD QUALITY METRICS PANEL */}
            <div className="bg-gradient-to-b from-[#1E2024] to-[#151618] border border-[#2D3036] rounded-2xl p-6 shadow-2xl relative overflow-hidden">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5 border-b border-white/5 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
                            <Sparkles size={22} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-bold text-white tracking-tight">Atlan RAG Triad Quality Framework</h2>
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                    Industry Standard
                                </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Evaluating Retrieval Noise, Groundedness (Hallucinations), and Answer Directness.
                            </p>
                        </div>
                    </div>
                    {latest_eval && (
                        <div className="text-right text-xs text-gray-500">
                            <div>Model: <strong className="text-gray-300">{latest_eval.model_name}</strong></div>
                            <div>Last evaluated: <span className="text-gray-400">{latest_eval.created_at}</span></div>
                        </div>
                    )}
                </div>

                {latest_eval ? (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                            <TriadCard
                                title="Faithfulness"
                                score={latest_eval.faithfulness}
                                description="Measures factual consistency against retrieved documents (Zero Hallucination)."
                                icon={ShieldCheck}
                                color="text-green-400"
                                barColor="bg-green-500"
                            />
                            <TriadCard
                                title="Context Relevance"
                                score={latest_eval.context_relevance}
                                description="Measures retrieval precision & signal-to-noise ratio in ChromaDB chunks."
                                icon={Target}
                                color="text-blue-400"
                                barColor="bg-blue-500"
                            />
                            <TriadCard
                                title="Answer Relevance"
                                score={latest_eval.answer_relevance}
                                description="Measures how directly the response addresses the SME user query."
                                icon={CheckCircle2}
                                color="text-purple-400"
                                barColor="bg-purple-500"
                            />
                            <TriadCard
                                title="Overall Triad Score"
                                score={latest_eval.overall_score}
                                description={`Composite quality score across ${latest_eval.test_cases_count} Golden SME test cases.`}
                                icon={Sparkles}
                                color="text-amber-400"
                                barColor="bg-gradient-to-r from-amber-500 to-yellow-400"
                            />
                        </div>

                        {/* Collapsible Test Case Breakdown Table */}
                        <div className="mt-4 pt-3 border-t border-white/5">
                            <button
                                onClick={() => setShowBreakdown(!showBreakdown)}
                                className="flex items-center justify-between w-full text-xs text-gray-400 hover:text-gray-200 transition-colors py-1 cursor-pointer"
                            >
                                <span className="font-semibold uppercase tracking-wider">
                                    {showBreakdown ? 'Hide Detailed Benchmark Queries' : 'View Golden SME Benchmark Test Cases Breakdown'}
                                </span>
                                {showBreakdown ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>

                            {showBreakdown && latest_eval.results && (
                                <div className="mt-4 overflow-x-auto rounded-xl border border-[#2A2A2A]">
                                    <table className="w-full text-left text-xs text-gray-300">
                                        <thead className="bg-[#1F1F1F] text-gray-400 uppercase font-semibold">
                                            <tr>
                                                <th className="px-4 py-3">Test Case ID</th>
                                                <th className="px-4 py-3">Category</th>
                                                <th className="px-4 py-3">Query</th>
                                                <th className="px-4 py-3">Intent Match</th>
                                                <th className="px-4 py-3">Faithfulness</th>
                                                <th className="px-4 py-3">Context Rel.</th>
                                                <th className="px-4 py-3">Latency</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#2A2A2A] bg-[#161616]">
                                            {latest_eval.results.map((r, i) => (
                                                <tr key={i} className="hover:bg-[#222]">
                                                    <td className="px-4 py-2.5 font-mono text-gray-400">{r.id}</td>
                                                    <td className="px-4 py-2.5 font-semibold text-blue-400">{r.category}</td>
                                                    <td className="px-4 py-2.5 text-gray-200 max-w-xs truncate" title={r.query}>{r.query}</td>
                                                    <td className="px-4 py-2.5">
                                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                            r.intent_match ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                                                        }`}>
                                                            {r.detected_intent.toUpperCase()}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-green-400 font-medium">{r.faithfulness}%</td>
                                                    <td className="px-4 py-2.5 text-blue-400 font-medium">{r.context_relevance}%</td>
                                                    <td className="px-4 py-2.5 text-gray-400">{r.latency_ms}ms</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="py-8 text-center text-gray-400">
                        <p className="mb-3 text-sm">No benchmark evaluation has been recorded yet.</p>
                        <button
                            onClick={runBenchmark}
                            disabled={runningEval}
                            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-all shadow-md cursor-pointer"
                        >
                            Run First Evaluation Benchmark
                        </button>
                    </div>
                )}
            </div>

            {/* Standard KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    icon={Activity}
                    iconColor="text-blue-400"
                    bgColor="bg-blue-500/10"
                    label="Total Queries"
                    value={total_queries.toLocaleString()}
                    sub={<><span>{queries_trend}</span><span className="text-gray-500 ml-1">vs last 7 days</span></>}
                    subColor={parseFloat(queries_trend) >= 0 ? 'text-green-400' : 'text-red-400'}
                />
                <StatCard
                    icon={Zap}
                    iconColor="text-yellow-400"
                    bgColor="bg-yellow-500/10"
                    label="Avg Response Time"
                    value={`${avg_response_time_ms.toLocaleString()}ms`}
                    sub={latencyTrendStr}
                    subColor={latencyPositive ? 'text-green-400' : 'text-red-400'}
                />
                <StatCard
                    icon={FileText}
                    iconColor="text-emerald-400"
                    bgColor="bg-emerald-500/10"
                    label="Indexed Documents"
                    value={total_documents}
                    sub={`Across ${total_smes} SME tenant${total_smes !== 1 ? 's' : ''}`}
                />
                <StatCard
                    icon={BrainCircuit}
                    iconColor="text-purple-400"
                    bgColor="bg-purple-500/10"
                    label="Routing Accuracy"
                    value={
                        total_queries > 0
                            ? `${(((total_queries - (intent_breakdown?.clarify || 0)) / total_queries) * 100).toFixed(1)}%`
                            : 'N/A'
                    }
                    sub="Non-clarify queries resolved"
                />
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Daily Query Volume */}
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-6 shadow-xl lg:col-span-2">
                    <h3 className="text-lg font-medium text-white mb-1">Daily Query Volume</h3>
                    <p className="text-gray-500 text-xs mb-6">Queries processed per day over the last 14 days</p>
                    <div className="h-[260px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={daily_query_volume} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false} />
                                <XAxis dataKey="day" stroke="#666" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <YAxis stroke="#666" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip
                                    cursor={{ fill: '#2A2A2A' }}
                                    contentStyle={{ backgroundColor: '#222', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
                                />
                                <Bar dataKey="queries" name="Queries" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Routing Accuracy Chart */}
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-6 shadow-xl">
                    <h3 className="text-lg font-medium text-white mb-1">Routing Accuracy</h3>
                    <p className="text-gray-500 text-xs mb-6">% of queries successfully routed (non-clarify) — last 7 days</p>
                    <div className="h-[260px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={daily_accuracy} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false} />
                                <XAxis dataKey="name" stroke="#666" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <YAxis stroke="#666" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#222', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
                                    formatter={(v) => v !== null ? `${v}%` : 'No data'}
                                />
                                <Legend />
                                <Line
                                    type="monotone" dataKey="accuracy" name="Routing Accuracy %"
                                    stroke="#a855f7" strokeWidth={3}
                                    dot={{ r: 4, fill: '#a855f7', strokeWidth: 2, stroke: '#1A1A1A' }}
                                    activeDot={{ r: 6 }}
                                    connectNulls={false}
                                />
                                <Line
                                    type="monotone" dataKey="target" name="Target (85%)"
                                    stroke="#4b5563" strokeWidth={2} strokeDasharray="5 5" dot={false}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Average Response Time Chart */}
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-6 shadow-xl">
                    <h3 className="text-lg font-medium text-white mb-1">Average Response Time</h3>
                    <p className="text-gray-500 text-xs mb-6">Mean latency in ms per day — last 7 days</p>
                    <div className="h-[260px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={daily_latency} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <defs>
                                    <linearGradient id="colorMs" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#eab308" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false} />
                                <XAxis dataKey="day" stroke="#666" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <YAxis stroke="#666" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} unit="ms" />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#222', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
                                    formatter={(v) => [`${v}ms`, 'Avg Latency']}
                                />
                                <Area type="monotone" dataKey="ms" name="Response Time" stroke="#eab308" strokeWidth={3} fillOpacity={1} fill="url(#colorMs)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Intent Breakdown Pie Chart */}
                {intentPieData.length > 0 && (
                    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-6 shadow-xl lg:col-span-2">
                        <h3 className="text-lg font-medium text-white mb-1">Intent Breakdown</h3>
                        <p className="text-gray-500 text-xs mb-6">Distribution of all query intents routed by the agent</p>
                        <div className="flex flex-col sm:flex-row items-center gap-8">
                            <div className="h-[240px] w-full sm:w-[300px] flex-shrink-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={intentPieData} cx="50%" cy="50%"
                                            innerRadius={70} outerRadius={110}
                                            paddingAngle={3} dataKey="value"
                                        >
                                            {intentPieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#222', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
                                            formatter={(v, n) => [v, n]}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex flex-col gap-3 w-full">
                                {intentPieData.map((item) => (
                                    <div key={item.name} className="flex items-center justify-between bg-[#111] border border-[#2A2A2A] rounded-xl px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                                            <span className="text-gray-300 font-medium">{item.name}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-white font-bold">{item.value}</span>
                                            <span className="text-gray-500 text-sm">
                                                ({total_queries > 0 ? ((item.value / total_queries) * 100).toFixed(1) : 0}%)
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MetricsAdmin;
