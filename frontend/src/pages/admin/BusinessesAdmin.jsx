import { useState, useEffect } from 'react';
import { Building2, Plus, RefreshCw, AlertCircle, Check } from 'lucide-react';
import apiClient from '../../api/client';
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";

const BusinessesAdmin = () => {
    const [smes, setSmes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [name, setName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [formError, setFormError] = useState('');
    const [created, setCreated] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const response = await apiClient.get('/core/smes/');
                setSmes(response.data);
            } catch (err) {
                console.error('Failed to load businesses', err);
                setError('Failed to load businesses from the server.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setCreated(null);
        setIsSaving(true);
        try {
            const response = await apiClient.post('/core/smes/', { name });
            setSmes(prev => [...prev, response.data].sort((a, b) => a.name.localeCompare(b.name)));
            setCreated(response.data.name);
            setName('');
        } catch (err) {
            console.error('Failed to create business', err);
            setFormError(err.response?.data?.detail || 'Could not create the business. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64" role="status">
                <div className="flex flex-col items-center gap-4">
                    <Spinner size="lg" className="text-[#2c7eff]" />
                    <div className="flex items-center gap-2 [--radius:1.2rem]">
                        <Badge variant="outline" className="border-[#2c7eff]/30 bg-[#2c7eff]/10 text-white/90 gap-1.5 py-1 px-3">
                            <Spinner data-icon="inline-start" className="text-[#2c7eff]" />
                            Loading businesses…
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

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-semibold text-white tracking-tight">Businesses</h1>
                <p className="text-gray-400 mt-1">
                    Each business has its own documents and its own database. Users only see their own business. Assign users on the Users page.
                </p>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl p-5"
            >
                <label htmlFor="business-name" className="block text-sm font-medium text-gray-300 mb-2">
                    Add a business
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                    <input
                        id="business-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        maxLength={255}
                        placeholder="Business name"
                        className="flex-1 bg-[#121212] border border-[#2A2A2A] text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#2c7eff]/60 transition-colors placeholder-gray-400"
                    />
                    <button
                        type="submit"
                        disabled={isSaving || !name.trim()}
                        className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2c7eff] hover:bg-[#206ee8] text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {isSaving ? (
                            <>
                                <Spinner data-icon="inline-start" className="text-white" />
                                <span>Adding…</span>
                            </>
                        ) : (
                            <>
                                <Plus size={16} aria-hidden="true" />
                                <span>Add business</span>
                            </>
                        )}
                    </button>
                </div>
                <div aria-live="polite">
                    {formError && (
                        <p role="alert" className="mt-3 text-sm text-red-300 flex items-center gap-2">
                            <AlertCircle size={14} aria-hidden="true" />
                            {formError}
                        </p>
                    )}
                    {created && (
                        <p role="status" className="mt-3 text-sm text-emerald-300 flex items-center gap-2">
                            <Check size={14} aria-hidden="true" />
                            {created} was added. You can now upload documents to it and assign users.
                        </p>
                    )}
                </div>
            </form>

            <p className="text-sm text-gray-400">
                Numeric questions need SQL data. Load it from the backend folder with{' '}
                <code className="bg-[#262626] text-gray-200 px-1.5 py-0.5 rounded text-xs">
                    python manage.py load_business_data "Business name" sales.csv
                </code>
            </p>

            <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-[#222222] text-gray-400 text-xs uppercase font-semibold">
                            <tr>
                                <th scope="col" className="px-6 py-4">Business</th>
                                <th scope="col" className="px-6 py-4">Documents</th>
                                <th scope="col" className="px-6 py-4">Users</th>
                                <th scope="col" className="px-6 py-4">SQL data</th>
                                <th scope="col" className="px-6 py-4">Added</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A2A2A]">
                            {smes.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                                        No businesses yet. Add the first one above.
                                    </td>
                                </tr>
                            ) : (
                                smes.map((sme) => (
                                    <tr key={sme.id} className="hover:bg-[#222222] transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-[#2A2A2A] rounded-lg text-[#2c7eff]">
                                                    <Building2 size={18} aria-hidden="true" />
                                                </div>
                                                <span className="font-medium text-gray-200">{sme.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 tabular-nums text-gray-400">{sme.document_count}</td>
                                        <td className="px-6 py-4 tabular-nums text-gray-400">{sme.member_count}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                                                sme.has_sql_data
                                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                    : 'bg-white/5 text-gray-400 border-white/10'
                                            }`}>
                                                {sme.has_sql_data ? 'Loaded' : 'None'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-400">
                                            {new Date(sme.created_at).toLocaleDateString()}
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

export default BusinessesAdmin;
