import React from "react";

const MessageBubble = ({ message }) => {
  const isUser = message.role === "user";

  return (
    <div className={`flex w-full animate-fade-in mb-6 ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`flex w-full ${isUser ? "max-w-[70%]" : "max-w-full"} gap-4 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
        
        {/* Agent Avatar (Only show for agent) */}
        {!isUser && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#202222] border border-[#2D2F2F] flex items-center justify-center mt-1">
             <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
             </svg>
          </div>
        )}

        {/* Message Content */}
        <div className={`flex flex-col gap-2 ${isUser ? "items-end w-full" : "w-full"}`}>
          {isUser ? (
             <div className="bg-[#202222] text-white px-5 py-3 rounded-2xl rounded-tr-sm inline-block">
                <p className="text-[15px] leading-relaxed whitespace-pre-wrap font-medium">
                  {message.content}
                </p>
             </div>
          ) : (
             <div className="text-white pt-1">
                <p className="text-[16px] leading-relaxed whitespace-pre-wrap font-normal">
                  {message.content}
                </p>
             </div>
          )}

          {/* Agent Metadata */}
          {!isUser && message.metadata && (
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {message.metadata.intent && (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-white/50 bg-white/5 border border-white/10 px-2 py-1 rounded">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  {message.metadata.intent.toUpperCase()}
                </span>
              )}
              {message.metadata.confidence > 0 && (
                <span className="text-[11px] font-medium text-white/40">
                  {Math.round(message.metadata.confidence * 100)}% Confidence
                </span>
              )}
              {message.metadata.latency_ms > 0 && (
                <span className="text-[11px] font-medium text-white/40">
                  {message.metadata.latency_ms}ms
                </span>
              )}

              {/* SQL Snippet View */}
              {message.metadata.sql_generated && (
                <div className="w-full mt-3 bg-[#202222] border border-[#2D2F2F] rounded-lg p-3">
                  <div className="text-[10px] uppercase font-bold text-white/40 mb-2 tracking-widest">
                    Executed SQL
                  </div>
                  <code className="text-[13px] font-mono text-white/80 break-all">
                    {message.metadata.sql_generated}
                  </code>
                </div>
              )}

              {/* Follow-up string */}
              {message.metadata.follow_up && (
                <div className="w-full mt-2">
                  <button className="flex items-center gap-2 px-3 py-1.5 border border-[#2D2F2F] bg-[#202222] hover:bg-[#2B2D2D] rounded-full text-[13px] text-white/80 transition-colors">
                    <svg className="w-4 h-4 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                    </svg>
                    {message.metadata.follow_up}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
