import React, { useState, useRef } from "react";
import apiClient from "../api/client";

const DocumentUpload = () => {
  const [file, setFile] = useState(null);
  const [docType, setDocType] = useState("invoice");
  const [smeId, setSmeId] = useState("00000000-0000-0000-0000-000000000000"); // Mock
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // { type: 'success' | 'error', text: '' }
  const fileInputRef = useRef(null);

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setIsUploading(true);
    setUploadStatus(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("doc_type", docType);
    formData.append("sme_id", smeId);

    try {
      const response = await apiClient.post("upload/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setUploadStatus({
        type: "success",
        text: `Uploaded ${response.data.vector_ids.length} chunks`,
      });
      setFile(null); // Reset
    } catch (err) {
      console.error(err);
      setUploadStatus({
        type: "error",
        text: "Upload failed.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="w-full max-w-sm p-4">
      <h3 className="text-lg font-semibold text-white mb-4">Attach Knowledge</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-white/60">Type</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full bg-[#191A1A] border border-[#2D2F2F] rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-white/20 transition-colors"
            >
              <option value="invoice">Invoice</option>
              <option value="report">Report</option>
              <option value="policy">Policy</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-white/60">SME ID</label>
            <input
              type="text"
              value={smeId}
              onChange={(e) => setSmeId(e.target.value)}
              className="w-full bg-[#191A1A] border border-[#2D2F2F] rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-white/20 transition-colors"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleChange}
            accept=".pdf,.docx,.txt,.csv,.xlsx"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 py-2 px-4 rounded-lg bg-[#191A1A] border border-[#2D2F2F] hover:bg-[#2B2D2D] text-sm text-white/80 transition-colors border-dashed"
          >
            {file ? file.name : "Select File..."}
          </button>
        </div>

        {uploadStatus && (
          <div className={`p-2.5 rounded-lg text-xs font-medium ${uploadStatus.type === 'success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
            {uploadStatus.text}
          </div>
        )}

        <button
          type="submit"
          disabled={!file || isUploading}
          className={`w-full py-2 px-4 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2
            ${
              !file || isUploading
                ? "bg-white/10 text-white/30 cursor-not-allowed"
                : "bg-white text-black hover:bg-white/90"
            }`}
        >
          {isUploading ? (
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : "Upload"}
        </button>
      </form>
    </div>
  );
};

export default DocumentUpload;
