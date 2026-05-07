import React, { useState, useRef } from "react";
import apiClient from "../api/client";

const DocumentUpload = () => {
  const [file, setFile] = useState(null);
  const [docType, setDocType] = useState("invoice");
  const [smeId, setSmeId] = useState("00000000-0000-0000-0000-000000000000"); // Mock
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // { type: 'success' | 'error', text: '' }
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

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
        text: `Document ingested successfully! Vector IDs generated: ${response.data.vector_ids.length}`,
      });
      setFile(null); // Reset
    } catch (err) {
      console.error(err);
      setUploadStatus({
        type: "error",
        text:
          err.response?.data?.error ||
          "Upload failed. Ensure backend is running and SME exists.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-8 rounded-3xl bg-white/10 dark:bg-gray-900/40 backdrop-blur-xl border border-white/20 dark:border-gray-700 shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300 hover:shadow-[0_8px_40px_rgba(139,92,246,0.15)]">
      <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 mb-2">
        Knowledge Base Upload
      </h2>
      <p className="text-gray-600 dark:text-gray-400 mb-8 font-medium">
        Ingest unstructured documents (PDF, DOCX, CSV) to beef up your RAG
        agent's intelligence.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2 relative">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Document Type
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full bg-white/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-purple-500 focus:outline-none backdrop-blur-sm transition-all appearance-none"
            >
              <option value="invoice">Invoice</option>
              <option value="report">Report</option>
              <option value="policy">Policy</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              SME Tenant ID
            </label>
            <input
              type="text"
              value={smeId}
              onChange={(e) => setSmeId(e.target.value)}
              placeholder="e.g. 11111111..."
              className="w-full bg-white/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-purple-500 focus:outline-none backdrop-blur-sm transition-all"
            />
          </div>
        </div>

        <div
          className={`relative w-full rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-12 transition-all duration-300 cursor-pointer overflow-hidden group
            ${dragActive ? "border-purple-500 bg-purple-50/50 dark:bg-purple-900/20" : "border-gray-300 dark:border-gray-600 bg-gray-50/50 dark:bg-gray-800/30"}
            ${file ? "border-green-400 bg-green-50/50 dark:bg-green-900/20" : "hover:border-purple-400 hover:bg-purple-50/30"}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleChange}
            accept=".pdf,.docx,.txt,.csv,.xlsx"
          />
          <div className="flex flex-col items-center justify-center space-y-4 pointer-events-none">
            {file ? (
              <div className="flex flex-col items-center animate-fade-in-up">
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-800 flex items-center justify-center mb-3">
                  <svg
                    className="w-8 h-8 text-green-500 dark:text-green-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                </div>
                <p className="text-lg font-bold text-gray-800 dark:text-gray-200">
                  {file.name}
                </p>
                <p
                  className="text-sm rounded hover:text-red-500 mt-2 font-medium bg-red-100/50 px-2 py-1 text-red-600 pointer-events-auto cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                >
                  Remove file
                </p>
              </div>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <svg
                    className="w-10 h-10 text-indigo-500 dark:text-indigo-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.5"
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    ></path>
                  </svg>
                </div>
                <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                  Drag & drop your file here
                </p>
                <p className="text-sm text-gray-500 border border-gray-200 dark:border-gray-700 px-4 py-1.5 rounded-full bg-white shadow-sm dark:bg-gray-800">
                  Or click to browse
                </p>
              </>
            )}
          </div>
        </div>

        {uploadStatus && (
          <div
            className={`p-4 rounded-xl border animate-fade-in flex items-center gap-3 ${
              uploadStatus.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-300"
                : "bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300"
            }`}
          >
            {uploadStatus.type === "success" ? (
              <svg
                className="w-6 h-6 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                ></path>
              </svg>
            ) : (
              <svg
                className="w-6 h-6 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                ></path>
              </svg>
            )}
            <p className="text-sm font-semibold">{uploadStatus.text}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={!file || isUploading}
          className={`w-full py-4 px-6 rounded-xl font-bold text-lg text-white shadow-lg transition-all duration-300 flex items-center justify-center gap-3
            ${
              !file || isUploading
                ? "bg-gray-400 cursor-not-allowed opacity-70"
                : "bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 hover:shadow-indigo-500/25 active:scale-[0.98]"
            }`}
        >
          {isUploading ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-2 h-6 w-6 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              Processing & Embedding...
            </>
          ) : (
            <>
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                ></path>
              </svg>
              Ingest Document
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default DocumentUpload;
