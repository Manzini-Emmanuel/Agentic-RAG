import React from 'react';
import DocumentUpload from '../components/DocumentUpload';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Ingestion = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-[#191A1A] text-white p-8">
            <div className="max-w-4xl mx-auto">
                <header className="flex justify-between items-center mb-12 border-b border-[#2D2F2F] pb-4">
                    <h1 className="text-3xl font-bold font-serif tracking-tight">Admin Ingestion</h1>
                    <div className="flex gap-4 items-center">
                        <button 
                            onClick={() => navigate('/')}
                            className="text-sm font-medium hover:text-purple-400 transition-colors"
                        >
                            Back to Chat
                        </button>
                        <span className="text-sm text-white/70">Admin: {user?.username}</span>
                        <button 
                            onClick={logout}
                            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-sm font-medium rounded-full transition-colors border border-white/5"
                        >
                            Sign Out
                        </button>
                    </div>
                </header>
                
                <div className="bg-[#202222] border border-[#2D2F2F] rounded-2xl p-6 shadow-xl">
                    <h2 className="text-xl mb-4 font-medium">Upload Document for RAG</h2>
                    <p className="text-white/60 mb-8 text-sm">
                        Upload PDFs, text files, or markdown. They will be processed, chunked, and embedded into the Chroma database.
                    </p>
                    <DocumentUpload />
                </div>
            </div>
        </div>
    );
};

export default Ingestion;
