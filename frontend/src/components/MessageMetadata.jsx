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
 * Intent, confidence, latency, sources, executed SQL and the follow-up suggestion
 * for one assistant message.
 */
const MessageMetadata = ({ metadata, onFollowUpClick }) => {
  const { intent, confidence, latency_ms, sources, sql_generated, follow_up } = metadata;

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
            <FileText className="w-3 h-3" aria-hidden="true" /> Sources:
          </span>
          {sources.map((src) => (
            <span
              key={src}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#202222] border border-[#2D2F2F] text-white/80"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400" aria-hidden="true"></span>
              {src}
            </span>
          ))}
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
