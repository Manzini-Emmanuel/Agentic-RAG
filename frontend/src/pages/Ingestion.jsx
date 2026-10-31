import DocumentUpload from '../components/DocumentUpload';

const Ingestion = () => (
    <div className="space-y-6">
        <div>
            <h1 className="text-3xl font-semibold text-white tracking-tight">Upload Documents</h1>
            <p className="text-gray-400 mt-1">
                Files are read, split into chunks and indexed so the agent can search and cite them.
            </p>
        </div>

        <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] p-6">
            <DocumentUpload />
        </div>
    </div>
);

export default Ingestion;
