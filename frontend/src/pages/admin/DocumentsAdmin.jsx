import React, { useState, useEffect } from 'react';
import { Search, Filter, Download, Trash2, Eye, FileText } from 'lucide-react';
import apiClient from '../../api/client';

const DocumentsAdmin = () => {
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchDocuments = async () => {
            try {
                const response = await apiClient.get('/documents/all/');
                const formattedDocs = response.data.map(doc => ({
                    id: doc.id,
                    name: doc.filename,
                    type: doc.doc_type || 'Unknown',
                    size: 'N/A', // Update when backend provides size
                    uploadedBy: 'System', // Update when backend provides uploader
                    uploadDate: new Date(doc.created_at || Date.now()).toLocaleDateString(),
                    status: doc.vector_ids && doc.vector_ids.length > 0 ? 'Processed' : 'Processing'
                }));
                setDocuments(formattedDocs);
                setLoading(false);
            } catch (err) {
                console.error("Failed to fetch documents", err);
                setError("Failed to load documents from the server.");
                setLoading(false);
            }
        };

        fetchDocuments();
    }, []);

    if (loading) return <div className="text-white p-8">Loading documents...</div>;
    if (error) return <div className="text-red-400 p-8">{error}</div>;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">All Documents</h1>
                    <p className="text-gray-400 mt-1">Manage and view every document uploaded to the system.</p>
                </div>
                
                <div className="flex gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={16} className="text-gray-500" />
                        </div>
                        <input
                            type="text"
                            placeholder="Search documents..."
                            className="w-full bg-[#1A1A1A] border border-[#2A2A2A] text-white rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder-gray-500"
                        />
                    </div>
                    <button className="bg-[#1A1A1A] border border-[#2A2A2A] text-gray-300 hover:text-white px-4 py-2 rounded-xl flex items-center gap-2 transition-colors">
                        <Filter size={16} />
                        <span className="hidden sm:inline">Filter</span>
                    </button>
                </div>
            </div>

            {/* Main Table Card */}
            <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-[#222222] text-gray-400 text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">Document Name</th>
                                <th className="px-6 py-4">Type</th>
                                <th className="px-6 py-4">Size</th>
                                <th className="px-6 py-4">Uploaded By</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A2A2A]">
                            {documents.map((doc) => (
                                <tr key={doc.id} className="hover:bg-[#222222] transition-colors group">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-[#2A2A2A] rounded-lg text-blue-400">
                                                <FileText size={18} />
                                            </div>
                                            <span className="font-medium text-gray-200">{doc.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-400">{doc.type}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-400">{doc.size}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-400">{doc.uploadedBy}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-400">{doc.uploadDate}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                                            doc.status === 'Processed' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                                            doc.status === 'Processing' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                                            'bg-red-500/10 text-red-400 border-red-500/20'
                                        }`}>
                                            {doc.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-gray-400">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button className="p-1.5 hover:bg-[#2A2A2A] hover:text-blue-400 rounded-md transition-colors" title="View">
                                                <Eye size={18} />
                                            </button>
                                            <button className="p-1.5 hover:bg-[#2A2A2A] hover:text-green-400 rounded-md transition-colors" title="Download">
                                                <Download size={18} />
                                            </button>
                                            <button className="p-1.5 hover:bg-[#2A2A2A] hover:text-red-400 rounded-md transition-colors" title="Delete">
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="px-6 py-4 border-t border-[#2A2A2A] bg-[#161616] flex items-center justify-between text-sm text-gray-400">
                    <span>Showing 1 to 5 of {documents.length} entries</span>
                    <div className="flex gap-1">
                        <button className="px-3 py-1 rounded-md bg-[#2A2A2A] hover:bg-[#333] transition-colors disabled:opacity-50" disabled>Prev</button>
                        <button className="px-3 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-500 transition-colors">1</button>
                        <button className="px-3 py-1 rounded-md bg-[#2A2A2A] hover:bg-[#333] transition-colors">2</button>
                        <button className="px-3 py-1 rounded-md bg-[#2A2A2A] hover:bg-[#333] transition-colors">Next</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DocumentsAdmin;
