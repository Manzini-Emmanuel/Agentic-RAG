import React from "react";

const MessageBubble = ({ message }) => {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex w-full ${isUser ? "justify-end" : "justify-start"} animate-fade-in-up mb-6`}
    >
      <div
        className={`flex max-w-[80%] items-start gap-4 ${isUser ? "flex-row-reverse" : "flex-row"}`}
      >
        {/* Avatar */}
        <div
          className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-md border-2
          ${
            isUser
              ? "bg-gradient-to-tr from-purple-500 to-indigo-500 border-white dark:border-gray-800"
              : "bg-white dark:bg-gray-800 border-indigo-200 dark:border-indigo-900"
          }
        `}
        >
          {isUser ? (
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              ></path>
            </svg>
          ) : (
            <svg
              className="w-6 h-6 text-indigo-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 10V3L4 14h7v7l9-11h-7z"
              ></path>
            </svg>
          )}
        </div>

        {/* Message Content Bubble */}
        <div
          className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}
        >
          <div
            className={`px-6 py-4 rounded-3xl shadow-sm relative group transition-all
              ${
                isUser
                  ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-tr-sm"
                  : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-100 dark:border-gray-700 rounded-tl-sm hover:shadow-md hover:shadow-indigo-500/10"
              }
            `}
          >
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap font-medium">
              {message.content}
            </p>
          </div>

          {/* Agent Metadata (Intent / SQL / Confidence / Sources) */}
          {!isUser && message.metadata && (
            <div className="flex flex-col gap-2 w-full max-w-lg mt-1 px-2">
              {/* Intent & Confidence badges */}
              <div className="flex items-center gap-3">
                {message.metadata.intent && (
                  <span
                    className={`text-xs font-bold uppercase px-2.5 py-1 rounded-md border 
                        ${
                          message.metadata.intent === "sql"
                            ? "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-900/30"
                            : message.metadata.intent === "rag"
                              ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-900/30"
                              : "bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400"
                        }`}
                  >
                    {message.metadata.intent}
                  </span>
                )}
                {message.metadata.confidence > 0 && (
                  <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 flex items-center">
                    <svg
                      className="w-3 h-3 mr-1"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      ></path>
                    </svg>
                    {Math.round(message.metadata.confidence * 100)}% Confidence
                  </span>
                )}
                {message.metadata.latency_ms > 0 && (
                  <span className="text-xs font-semibold text-gray-400 dark:text-gray-500">
                    ⏱️ {message.metadata.latency_ms}ms
                  </span>
                )}
              </div>

              {/* SQL Snippet View */}
              {message.metadata.sql_generated && (
                <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3 shadow-inner overflow-x-auto my-2 group opacity-90 hover:opacity-100 transition-opacity">
                  <div className="text-[10px] uppercase font-bold text-gray-500 mb-1 tracking-wider flex justify-between">
                    <span>Executed SQL</span>
                  </div>
                  <code className="text-xs font-mono text-purple-600 dark:text-purple-400 whitespace-pre">
                    {message.metadata.sql_generated}
                  </code>
                </div>
              )}

              {/* Follow-up string */}
              {message.metadata.follow_up && (
                <div className="mt-2 inline-flex border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-900/20 rounded-full px-4 py-1.5 text-xs text-purple-700 dark:text-purple-300 font-semibold max-w-fit hover:bg-purple-100 hover:scale-[1.02] transition-transform cursor-pointer">
                  ⚡ {message.metadata.follow_up}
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
