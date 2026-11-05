import { useState, useRef, useEffect } from "react";
import { CheckCircle2, AlertCircle, UploadCloud, FileText, Image as ImageIcon } from "lucide-react";
import apiClient from "../api/client";

const ALLOWED_DOCUMENTS = [".pdf", ".docx", ".doc", ".txt", ".csv", ".xlsx", ".xls"];
const ALLOWED_PICTURES = [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff", ".tif", ".svg"];
const ALLOWED_EXTENSIONS = [...ALLOWED_DOCUMENTS, ...ALLOWED_PICTURES];

const fieldClass =
  "w-full bg-[#191A1A] border border-[#2D2F2F] rounded-lg px-3 py-2 text-white text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 transition-colors";
const labelClass = "block text-xs font-medium text-white/70 mb-1.5";

const getExtension = (name) => {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
};

const isPicture = (name) => {
  const ext = getExtension(name);
  return ALLOWED_PICTURES.includes(ext);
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

    // 1. Strictly allow only documents and pictures
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setFile(null);
      setUploadStatus({
        type: "error",
        text: `Invalid file format "${ext || "unknown"}". Only documents (${ALLOWED_DOCUMENTS.join(", ")}) and pictures (${ALLOWED_PICTURES.join(", ")}) are permitted. Executable and binary files are rejected.`,
      });
      return;
    }

    // 2. Reject empty files
    if (selected.size === 0) {
      setFile(null);
      setUploadStatus({
        type: "error",
        text: `File "${selected.name}" is empty (0 bytes) and cannot be processed.`,
      });
      return;
    }

    // 3. Reject oversized files (> 25MB)
    if (selected.size > 25 * 1024 * 1024) {
      const sizeMb = (selected.size / (1024 * 1024)).toFixed(1);
      setFile(null);
      setUploadStatus({
        type: "error",
        text: `File "${selected.name}" (${sizeMb}MB) exceeds the maximum limit of 25MB.`,
      });
      return;
    }

    // Auto-select "picture" if image file
    if (isPicture(selected.name) && docType === "invoice") {
      setDocType("picture");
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
        text: `${file.name} was successfully processed and indexed into ${chunks} ${chunks === 1 ? "chunk" : "chunks"}.`,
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
            Category / Type
          </label>
          <select
            id="doc-type"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className={`${fieldClass} cursor-pointer`}
          >
            <option value="invoice">Invoice / Receipt</option>
            <option value="report">Report / Statement</option>
            <option value="policy">Policy / Agreement</option>
            <option value="picture">Picture / Scanned Document</option>
            <option value="other">Other Document</option>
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
          accept={`${ALLOWED_EXTENSIONS.join(",")},image/*`}
        />
        {/* Accessible label for screen readers */}
        <label htmlFor="document-file" className="sr-only">Upload document</label>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`w-full flex flex-col items-center justify-center gap-2.5 py-7 px-4 rounded-xl border border-dashed text-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 ${
            isDragging
              ? "border-blue-400/80 bg-blue-500/10 text-white"
              : "border-[#3D3F3F] bg-[#191A1A] hover:bg-[#202222] text-white/80"
          }`}
        >
          {file ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                {isPicture(file.name) ? <ImageIcon className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
              </div>
              <span className="font-semibold text-white break-all">{file.name}</span>
              <span className="text-xs text-white/50">
                {(file.size / 1024).toFixed(0)} KB • Click to choose a different file
              </span>
            </div>
          ) : (
            <>
              <UploadCloud className="w-7 h-7 text-white/50" aria-hidden="true" />
              <div className="text-center">
                <span className="font-medium text-white block">Choose a file or drag & drop</span>
                <span className="text-xs text-white/50 mt-1 block">
                  Documents (.pdf, .docx, .xlsx, .csv, .txt) & Pictures (.png, .jpg, .webp, .svg)
                </span>
                <span className="text-[11px] text-emerald-400/80 mt-1 block">
                  Max file size: 25MB • Executables and scripts are strictly rejected
                </span>
              </div>
            </>
          )}
        </button>
      </div>

      <div aria-live="polite">
        {uploadStatus && (
          <div
            role={uploadStatus.type === "error" ? "alert" : "status"}
            className={`p-3.5 rounded-lg text-sm flex items-start gap-2.5 ${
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
            <span className="leading-relaxed">{uploadStatus.text}</span>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={!file || !smeId || isUploading}
        className={`w-full py-2.5 px-4 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 ${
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
            Processing & Indexing…
          </>
        ) : (
          "Upload & Ingest"
        )}
      </button>
    </form>
  );
};

export default DocumentUpload;
