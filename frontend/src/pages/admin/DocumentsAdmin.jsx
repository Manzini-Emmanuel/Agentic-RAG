import { useState, useEffect } from 'react';
import { Search, FileText, RefreshCw, AlertCircle, ExternalLink } from 'lucide-react';
import apiClient from '../../api/client';
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";

const STATUS_FILTERS = ['All', 'Processed', 'Processing'];

const DocumentsAdmin = () => {
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');

    useEffect(() => {
        const fetchDocuments = async () => {
            try {
                const response = await apiClient.get('/documents/all/');
                const formattedDocs = response.data.map(doc => ({
                    id: doc.id,
                    name: doc.filename,
                    type: doc.doc_type || 'Unknown',
                    uploadDate: doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : '—',
                    status: doc.vector_ids && doc.vector_ids.length > 0 ? 'Processed' : 'Processing',
                    hasFile: doc.has_file,
                    fileUrl: doc.file_url,
                }));
                setDocuments(formattedDocs);
            } catch (err) {
                console.error("Failed to fetch documents", err);
                setError("Failed to load documents from the server.");
            } finally {
                setLoading(false);
            }
        };

        fetchDocuments();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64" role="status">
                <div className="flex flex-col items-center gap-4">
                    <Spinner size="xl" className="text-[#2c7eff]" />
                    <div className="flex items-center gap-2 [--radius:1.2rem]">
                        <Badge variant="outline" className="border-[#2c7eff]/30 bg-[#2c7eff]/10 text-white/90 gap-1.5 py-1 px-3">
                            <Spinner data-icon="inline-start" className="text-[#2c7eff]" />
                            Loading documents…
                        </Badge>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-64" role="alert">
                <div className="flex flex-col items-center gap-3 text-center">
                    <AlertCircle size={28} className="text-red-400" aria-hidden="true" />
                    <span className="text-red-400 text-sm">{error}</span>
                </div>
            </div>
        );
    }

    const query = search.trim().toLowerCase();
    const filteredDocs = documents.filter(doc => {
        if (statusFilter !== 'All' && doc.status !== statusFilter) return false;
        if (!query) return true;
        return doc.name.toLowerCase().includes(query) || doc.type.toLowerCase().includes(query);
    });

    const handleOpenDocument = (doc) => {
        const token = localStorage.getItem('access_token');
        const url = `http://localhost:8000/api/documents/${doc.id}/file/?token=${encodeURIComponent(token || '')}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-semibold text-white tracking-tight">All Documents</h1>
                    <p className="text-gray-400 mt-1">Every document uploaded and indexed by the system.</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={16} className="text-gray-400" aria-hidden="true" />
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search documents"
                            aria-label="Search documents"
                            className="w-full bg-[#1A1A1A] border border-[#2A2A2A] text-white rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-[#2c7eff]/60 transition-colors placeholder-gray-400"
                        />
                    </div>
                    <div
                        className="flex gap-1 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl p-1"
                        role="group"
                        aria-label="Filter by status"
                    >
                        {STATUS_FILTERS.map(s => (
                            <button
                                key={s}
                                type="button"
                                onClick={() => setStatusFilter(s)}
                                aria-pressed={statusFilter === s}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                    statusFilter === s ? 'bg-[#2B2D2D] text-white' : 'text-gray-400 hover:text-white'
                                }`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-[#222222] text-gray-400 text-xs uppercase font-semibold">
                            <tr>
                                <th scope="col" className="px-6 py-4">Document Name</th>
                                <th scope="col" className="px-6 py-4">Type</th>
                                <th scope="col" className="px-6 py-4">Uploaded</th>
                                <th scope="col" className="px-6 py-4">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A2A2A]">
                            {filteredDocs.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                                        {documents.length === 0
                                            ? 'No documents have been uploaded yet.'
                                            : 'No documents match your filters.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredDocs.map((doc) => (
                                    <tr key={doc.id} className="hover:bg-[#222222] transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-[#2A2A2A] rounded-lg text-[#2c7eff]">
                                                    <FileText size={18} aria-hidden="true" />
                                                </div>
                                                {doc.hasFile ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenDocument(doc)}
                                                        className="font-medium text-gray-200 hover:text-[#2c7eff] hover:underline inline-flex items-center gap-1.5 cursor-pointer text-left transition-colors"
                                                        title={`Click to view file: ${doc.name}`}
                                                    >
                                                        <span>{doc.name}</span>
                                                        <ExternalLink size={13} className="text-[#2c7eff] shrink-0" />
                                                    </button>
                                                ) : (
                                                    <span className="font-medium text-gray-200" title="Physical file not available">{doc.name}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-400">{doc.type}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-400">{doc.uploadDate}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {doc.status === 'Processing' ? (
                                                <Badge variant="outline" className="border-[#2c7eff]/40 text-[#2c7eff] bg-[#2c7eff]/10">
                                                    <Spinner data-icon="inline-start" className="text-[#2c7eff]" />
                                                    Processing
                                                </Badge>
                                            ) : (
                                                <Badge variant="success">
                                                    Processed
                                                </Badge>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="px-6 py-4 border-t border-[#2A2A2A] bg-[#161616] text-sm text-gray-400">
                    Showing {filteredDocs.length} of {documents.length} documents
                </div>
            </div>
        </div>
    );
};

export default DocumentsAdmin;
