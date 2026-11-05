import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, ExternalLink } from "lucide-react";

/**
 * Code block with a language label and a copy button.
 */
const CodeBlock = ({ language, value }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3.5 rounded-xl border border-[#2D2F2F] bg-[#161717] overflow-hidden text-sm">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#1F2020] border-b border-[#2D2F2F] text-xs text-white/60">
        <span className="font-mono font-semibold uppercase tracking-wider text-[#2c7eff]">
          {language || "code"}
        </span>
        <button
          onClick={handleCopy}
          type="button"
          className="flex items-center gap-1.5 text-white/60 hover:text-white transition-colors cursor-pointer text-xs px-2 py-0.5 rounded hover:bg-white/10"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-400 font-medium" role="status">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-4 overflow-x-auto">
        <pre className="font-mono text-[13px] leading-relaxed text-white/90 m-0">
          <code>{value}</code>
        </pre>
      </div>
    </div>
  );
};

// The page already has one h1 and the chat is under it, so answers start at h3.
const markdownComponents = {
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-xl border border-[#2D2F2F]">
      <table className="min-w-full text-left text-sm border-collapse divide-y divide-[#2D2F2F]">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-[#202222] text-xs font-semibold uppercase tracking-wider text-white/70">
      {children}
    </thead>
  ),
  tbody: ({ children }) => (
    <tbody className="divide-y divide-[#2D2F2F]/50 bg-[#161717]/40">{children}</tbody>
  ),
  tr: ({ children }) => (
    <tr className="hover:bg-white/[0.03] transition-colors">{children}</tr>
  ),
  th: ({ children }) => (
    <th scope="col" className="px-4 py-3 font-semibold text-white/80">{children}</th>
  ),
  td: ({ children }) => <td className="px-4 py-2.5 text-white/90">{children}</td>,
  p: ({ children }) => (
    <p className="text-[15.5px] leading-relaxed text-white/90 mb-3.5 last:mb-0">{children}</p>
  ),
  h1: ({ children }) => (
    <h3 className="text-xl font-semibold text-white mt-5 mb-2.5 tracking-tight border-b border-[#2D2F2F] pb-1.5">
      {children}
    </h3>
  ),
  h2: ({ children }) => (
    <h4 className="text-lg font-semibold text-white mt-4 mb-2 tracking-tight">{children}</h4>
  ),
  h3: ({ children }) => (
    <h5 className="text-base font-semibold text-white mt-3.5 mb-1.5">{children}</h5>
  ),
  ul: ({ children }) => (
    <ul className="list-disc list-outside ml-5 space-y-1.5 my-3 text-white/90 text-[15px]">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal list-outside ml-5 space-y-1.5 my-3 text-white/90 text-[15px]">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed pl-1 text-white/90">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
  em: ({ children }) => <em className="italic text-white/90">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="border border-[#2D2F2F] bg-[#202222] px-4 py-2.5 rounded-xl my-3.5 text-white/80">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-[#2D2F2F] my-4" />,
  a: ({ href, children }) => {
    let targetHref = href || "#";
    const token = localStorage.getItem("access_token");
    if (href && (href.startsWith("/api/documents/") || href.includes("/api/documents/")) && token && !href.includes("token=")) {
      const sep = href.includes("?") ? "&" : "?";
      targetHref = `http://localhost:8000${href.startsWith("/") ? "" : "/"}${href}${sep}token=${encodeURIComponent(token)}`;
    }
    return (
      <a
        href={targetHref}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[#2c7eff] hover:underline underline-offset-2 transition-colors inline-flex items-center gap-1 font-medium"
      >
        <span>{children}</span>
        <ExternalLink className="w-3 h-3 inline-block shrink-0 opacity-70" />
      </a>
    );
  },
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children, ...props }) => {
    const match = /language-(\w+)/.exec(className || "");
    const isMultiLine = String(children).includes("\n");
    if (match || isMultiLine) {
      return (
        <CodeBlock
          language={match ? match[1] : ""}
          value={String(children).replace(/\n$/, "")}
        />
      );
    }
    return (
      <code
        className="bg-[#2A2B2B] text-emerald-300 font-mono text-[13px] px-1.5 py-0.5 rounded border border-[#3A3C3C]"
        {...props}
      >
        {children}
      </code>
    );
  },
};

const MarkdownMessage = ({ content }) => (
  <div className="max-w-none text-[15px] leading-relaxed">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
      {content}
    </ReactMarkdown>
  </div>
);

export default MarkdownMessage;
