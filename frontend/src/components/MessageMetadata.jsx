import { useState } from "react";
import {
  Copy,
  Check,
  Database,
  FileText,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

const INTENT_STYLES = {
  sql: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  rag: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  hybrid: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  clarify: "bg-amber-500/10 text-amber-400 border-amber-500/20",
};

const getIntentStyle = (intent) =>
  INTENT_STYLES[intent?.toLowerCase()] || "bg-white/5 text-white/60 border-white/10";

const SqlViewer = ({ sql }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full mt-1.5 rounded-xl border border-[#2D2F2F] bg-[#1a1b1b] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-white/70 hover:bg-white/5 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-1.5 text-blue-400">
          <Database className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Executed SQL Query</span>
        </span>
        <span className="flex items-center gap-1 text-[11px] text-white/60">
          {open ? "Hide" : "View"}
          {open ? (
            <ChevronUp className="w-3 h-3" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3 h-3" aria-hidden="true" />
          )}
        </span>
      </button>

      {open && (
        <div className="p-3 bg-[#131414] border-t border-[#2D2F2F] relative">
          <button
            type="button"
            onClick={handleCopy}
            className="absolute top-2.5 right-2.5 text-xs text-white/60 hover:text-white bg-white/5 hover:bg-white/10 px-2 py-1 rounded transition-colors flex items-center gap-1 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-400" role="status">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span>Copy SQL</span>
              </>
            )}
          </button>
          <pre className="text-[12.5px] font-mono text-emerald-400/90 whitespace-pre-wrap break-all pr-20 m-0 leading-relaxed">
            {sql}
          </pre>
        </div>
      )}
    </div>
  );
};

/**
 * Intent, confidence, latency, clickable cited sources, executed SQL and follow-up
 * suggestions for one assistant message.
 */
const MessageMetadata = ({ metadata, onFollowUpClick }) => {
  const { intent, confidence, latency_ms, sources, sql_generated, follow_up } = metadata;

  const handleOpenDocument = (src) => {
    const docId = typeof src === "object" ? src.document_id : null;
    const url = typeof src === "object" ? src.url : null;
    const filename = typeof src === "string" ? src : (src.filename || "Document");
    const token = localStorage.getItem("access_token");

    if (docId || url) {
      const endpoint = url || `/api/documents/${docId}/file/`;
      const fullUrl = `http://localhost:8000${endpoint.startsWith("/") ? "" : "/"}${endpoint}?token=${encodeURIComponent(token || "")}`;
      window.open(fullUrl, "_blank", "noopener,noreferrer");
    } else {
      alert(`Source file: "${filename}"\n\nThis document was indexed, but its physical file is not available on disk.`);
    }
  };

  return (
    <div className="w-full flex flex-col gap-2.5 mt-3 pt-3 border-t border-[#2D2F2F]/60">
      <div className="flex flex-wrap items-center gap-2">
        {intent && (
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getIntentStyle(intent)}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true"></span>
            {intent.toUpperCase()}
          </span>
        )}

        {confidence > 0 && (
          <span className="text-[11px] font-medium text-white/60 bg-white/5 px-2 py-0.5 rounded">
            {Math.round(confidence * 100)}% Confidence
          </span>
        )}

        {latency_ms > 0 && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/60 bg-white/5 px-2 py-0.5 rounded">
            <Clock className="w-3 h-3" aria-hidden="true" />
            {latency_ms}ms
          </span>
        )}
      </div>

      {sources && sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mt-1">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-white/60 flex items-center gap-1">
            <FileText className="w-3 h-3 text-[#2c7eff]" aria-hidden="true" /> Cited Sources:
          </span>
          {sources.map((src, idx) => {
            const filename = typeof src === "string" ? src : (src.filename || "Document");
            const docId = typeof src === "object" ? src.document_id : null;
            const hasLink = Boolean(docId || (typeof src === "object" && src.url));

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleOpenDocument(src)}
                title={hasLink ? `Click to view document: ${filename}` : filename}
                className={`group inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                  hasLink
                    ? "bg-[#202222] border-[#2D2F2F] hover:border-[#2c7eff]/60 hover:bg-[#2c7eff]/10 text-white/90 hover:text-white cursor-pointer shadow-sm hover:shadow-[#2c7eff]/20"
                    : "bg-[#202222] border-[#2D2F2F] text-white/60 cursor-default"
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#2c7eff] group-hover:scale-125 transition-transform"
                  aria-hidden="true"
                />
                <span className="truncate max-w-[240px]">{filename}</span>
                {hasLink && (
                  <ExternalLink
                    className="w-3 h-3 text-white/40 group-hover:text-[#2c7eff] transition-colors shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {sql_generated && <SqlViewer sql={sql_generated} />}

      {follow_up && (
        <div className="w-full mt-1">
          <button
            type="button"
            onClick={() => onFollowUpClick && onFollowUpClick(follow_up)}
            className="group inline-flex items-center gap-2 px-3.5 py-1.5 border border-[#2D2F2F] bg-[#202222] hover:bg-[#2B2D2D] hover:border-white/20 rounded-full text-[13px] text-white/80 hover:text-white transition-colors cursor-pointer text-left"
          >
            <ArrowRight
              className="w-3.5 h-3.5 shrink-0 text-emerald-400 group-hover:translate-x-0.5 transition-transform"
              aria-hidden="true"
            />
            <span>{follow_up}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default MessageMetadata;
