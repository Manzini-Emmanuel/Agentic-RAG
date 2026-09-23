import React from 'react';
import { 
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    AreaChart, Area, BarChart, Bar, Legend 
} from 'recharts';
import { Activity, Zap, Server, BrainCircuit } from 'lucide-react';

const MetricsAdmin = () => {
    // Mock Data for charts
    const accuracyData = [
        { name: 'Mon', accuracy: 82, target: 85 },
        { name: 'Tue', accuracy: 84, target: 85 },
        { name: 'Wed', accuracy: 89, target: 85 },
        { name: 'Thu', accuracy: 91, target: 85 },
        { name: 'Fri', accuracy: 94, target: 85 },
        { name: 'Sat', accuracy: 93, target: 85 },
        { name: 'Sun', accuracy: 96, target: 85 },
    ];

    const responseTimeData = [
        { time: '00:00', ms: 450 },
        { time: '04:00', ms: 300 },
        { time: '08:00', ms: 800 },
        { time: '12:00', ms: 1200 },
        { time: '16:00', ms: 950 },
        { time: '20:00', ms: 600 },
    ];

    const queryVolumeData = [
        { day: '1', queries: 120 },
        { day: '2', queries: 250 },
        { day: '3', queries: 180 },
        { day: '4', queries: 300 },
        { day: '5', queries: 450 },
        { day: '6', queries: 380 },
        { day: '7', queries: 500 },
    ];

    return (
        <div className="space-y-6">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white tracking-tight">Dashboard & Metrics</h1>
                <p className="text-gray-400 mt-1">Real-time overview of system performance and AI model accuracy.</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-5 shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <BrainCircuit size={64} />
                    </div>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-purple-500/10 text-purple-400 rounded-lg">
                            <BrainCircuit size={20} />
                        </div>
                        <h3 className="text-gray-400 font-medium">Model Accuracy</h3>
                    </div>
                    <div className="text-3xl font-bold text-white">94.2%</div>
                    <div className="text-green-400 text-sm mt-2 flex items-center gap-1">
                        <span>↑ 2.4%</span>
                        <span className="text-gray-500">vs last week</span>
                    </div>
                </div>

                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-5 shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Zap size={64} />
                    </div>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-yellow-500/10 text-yellow-400 rounded-lg">
                            <Zap size={20} />
                        </div>
                        <h3 className="text-gray-400 font-medium">Avg Response Time</h3>
                    </div>
                    <div className="text-3xl font-bold text-white">840ms</div>
                    <div className="text-green-400 text-sm mt-2 flex items-center gap-1">
                        <span>↓ 120ms</span>
                        <span className="text-gray-500">vs last week</span>
                    </div>
                </div>

                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-5 shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Activity size={64} />
                    </div>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                            <Activity size={20} />
                        </div>
                        <h3 className="text-gray-400 font-medium">Total Queries</h3>
                    </div>
                    <div className="text-3xl font-bold text-white">12,450</div>
                    <div className="text-green-400 text-sm mt-2 flex items-center gap-1">
                        <span>↑ 18%</span>
                        <span className="text-gray-500">vs last week</span>
                    </div>
                </div>

                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-5 shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Server size={64} />
                    </div>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
                            <Server size={20} />
                        </div>
                        <h3 className="text-gray-400 font-medium">System Uptime</h3>
                    </div>
                    <div className="text-3xl font-bold text-white">99.99%</div>
                    <div className="text-gray-500 text-sm mt-2">
                        Last downtime: 42 days ago
                    </div>
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Accuracy Chart */}
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-6 shadow-xl">
                    <h3 className="text-lg font-medium text-white mb-6">Model Accuracy Trend</h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={accuracyData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false} />
                                <XAxis dataKey="name" stroke="#666" tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                                <YAxis stroke="#666" tick={{fill: '#888'}} axisLine={false} tickLine={false} domain={[70, 100]} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#222', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
                                    itemStyle={{ color: '#fff' }}
                                />
                                <Legend />
                                <Line type="monotone" dataKey="accuracy" name="Actual Accuracy %" stroke="#a855f7" strokeWidth={3} dot={{r: 4, fill: '#a855f7', strokeWidth: 2, stroke: '#1A1A1A'}} activeDot={{r: 6}} />
                                <Line type="monotone" dataKey="target" name="Target (85%)" stroke="#4b5563" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Response Time Chart */}
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-6 shadow-xl">
                    <h3 className="text-lg font-medium text-white mb-6">Average Response Time (ms)</h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={responseTimeData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <defs>
                                    <linearGradient id="colorMs" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#eab308" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#eab308" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false} />
                                <XAxis dataKey="time" stroke="#666" tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                                <YAxis stroke="#666" tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#222', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
                                />
                                <Area type="monotone" dataKey="ms" name="Response Time" stroke="#eab308" strokeWidth={3} fillOpacity={1} fill="url(#colorMs)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Query Volume Chart */}
                <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-6 shadow-xl lg:col-span-2">
                    <h3 className="text-lg font-medium text-white mb-6">Daily Query Volume</h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={queryVolumeData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false} />
                                <XAxis dataKey="day" stroke="#666" tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                                <YAxis stroke="#666" tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                                <Tooltip 
                                    cursor={{fill: '#2A2A2A'}}
                                    contentStyle={{ backgroundColor: '#222', border: '1px solid #333', borderRadius: '8px', color: '#fff' }}
                                />
                                <Bar dataKey="queries" name="Queries Processed" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={50} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MetricsAdmin;
