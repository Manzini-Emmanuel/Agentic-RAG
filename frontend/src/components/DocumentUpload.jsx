import { useState, useRef, useEffect } from "react";
import { CheckCircle2, AlertCircle, UploadCloud } from "lucide-react";
import apiClient from "../api/client";

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".csv", ".xlsx"];

const fieldClass =
  "w-full bg-[#191A1A] border border-[#2D2F2F] rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-400/60 transition-colors";
const labelClass = "block text-xs font-medium text-white/70 mb-1.5";

const getExtension = (name) => {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
};

const extractErrorMessage = (err) => {
  const data = err.response?.data;
  if (!data) return "Could not reach the server. Check that the backend is running.";
  if (typeof data === "string") return data;
  if (data.error) return data.error;
  if (data.detail) return data.detail;
  // DRF validation errors: { field: ["message", ...] }
  const first = Object.entries(data)[0];
  if (first) {
    const [field, messages] = first;
    const text = Array.isArray(messages) ? messages[0] : messages;
    return `${field}: ${text}`;
  }
  return "Upload failed.";
};

const DocumentUpload = () => {
  const [file, setFile] = useState(null);
  const [docType, setDocType] = useState("invoice");
  const [smes, setSmes] = useState([]);
  const [smeId, setSmeId] = useState("");
  const [smeState, setSmeState] = useState("loading"); // 'loading' | 'ready' | 'error'
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // { type: 'success' | 'error', text }
  const fileInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const loadSmes = async () => {
      try {
        const response = await apiClient.get("core/smes/");
        if (cancelled) return;
        setSmes(response.data);
        setSmeId(response.data[0]?.id ?? "");
        setSmeState("ready");
      } catch (err) {
        console.error(err);
        if (!cancelled) setSmeState("error");
      }
    };
    loadSmes();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectFile = (selected) => {
    if (!selected) return;
    const ext = getExtension(selected.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setFile(null);
      setUploadStatus({
        type: "error",
        text: `${ext || "This file type"} is not supported. Use ${ALLOWED_EXTENSIONS.join(", ")}.`,
      });
      return;
    }
    setUploadStatus(null);
    setFile(selected);
  };

  const handleChange = (e) => {
    selectFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    selectFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !smeId) return;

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
      const chunks = response.data.vector_ids?.length ?? 0;
      setUploadStatus({
        type: "success",
        text: `${file.name} was processed into ${chunks} ${chunks === 1 ? "chunk" : "chunks"}.`,
      });
      setFile(null);
    } catch (err) {
      console.error(err);
      setUploadStatus({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xl space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="doc-type" className={labelClass}>
            Document type
          </label>
          <select
            id="doc-type"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className={`${fieldClass} cursor-pointer`}
          >
            <option value="invoice">Invoice</option>
            <option value="report">Report</option>
            <option value="policy">Policy</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="sme-id" className={labelClass}>
            Business (SME)
          </label>
          <select
            id="sme-id"
            value={smeId}
            onChange={(e) => setSmeId(e.target.value)}
            disabled={smeState !== "ready" || smes.length === 0}
            className={`${fieldClass} cursor-pointer disabled:cursor-not-allowed disabled:text-white/50`}
          >
            {smeState === "loading" && <option value="">Loading…</option>}
            {smeState === "error" && <option value="">Could not load businesses</option>}
            {smeState === "ready" && smes.length === 0 && (
              <option value="">No businesses found</option>
            )}
            {smes.map((sme) => (
              <option key={sme.id} value={sme.id}>
                {sme.name}
              </option>
            ))}
          </select>
          {smeState === "error" && (
            <p className="mt-1.5 text-xs text-red-300" role="alert">
              Check that the backend is running, then reload the page.
            </p>
          )}
          {smeState === "ready" && smes.length === 0 && (
            <p className="mt-1.5 text-xs text-white/60">
              Create an SME first (for example with populate_demo_db.py).
            </p>
          )}
        </div>
      </div>

      <div>
        <input
          ref={fileInputRef}
          id="document-file"
          type="file"
          className="sr-only"
          tabIndex={-1}
          onChange={handleChange}
          accept={ALLOWED_EXTENSIONS.join(",")}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`w-full flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-xl border border-dashed text-sm transition-colors cursor-pointer ${
            isDragging
              ? "border-blue-400/70 bg-blue-500/5 text-white"
              : "border-[#3D3F3F] bg-[#191A1A] hover:bg-[#2B2D2D] text-white/80"
          }`}
        >
          <UploadCloud className="w-6 h-6 text-white/60" aria-hidden="true" />
          {file ? (
            <span className="font-medium text-white break-all">{file.name}</span>
          ) : (
            <>
              <span className="font-medium">Choose a file or drop it here</span>
              <span className="text-xs text-white/60">
                {ALLOWED_EXTENSIONS.join(", ")}
              </span>
            </>
          )}
        </button>
      </div>

      <div aria-live="polite">
        {uploadStatus && (
          <div
            role={uploadStatus.type === "error" ? "alert" : "status"}
            className={`p-3 rounded-lg text-sm flex items-start gap-2 ${
              uploadStatus.type === "success"
                ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                : "bg-red-500/10 text-red-300 border border-red-500/20"
            }`}
          >
            {uploadStatus.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            )}
            <span>{uploadStatus.text}</span>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={!file || !smeId || isUploading}
        className={`w-full py-2.5 px-4 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 ${
          !file || !smeId || isUploading
            ? "bg-white/10 text-white/50 cursor-not-allowed"
            : "bg-white text-black hover:bg-white/90 cursor-pointer"
        }`}
      >
        {isUploading ? (
          <>
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Processing…
          </>
        ) : (
          "Upload"
        )}
      </button>
    </form>
  );
};

export default DocumentUpload;
