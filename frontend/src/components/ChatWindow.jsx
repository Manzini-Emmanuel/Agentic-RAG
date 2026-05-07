import React, { useState, useRef, useEffect } from "react";
import MessageBubble from "./MessageBubble";
import apiClient from "../api/client";

const ChatWindow = () => {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "agent",
      content:
        "Hello! I am your SME Business Intelligence Agent. Ask me anything about your documents or databases (like your sales, stock, invoices).",
      metadata: null,
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [smeId] = useState("00000000-0000-0000-0000-000000000000"); // Mock SME ID
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || isThinking) return;

    const userMessage = { id: Date.now(), role: "user", content: inputText };
    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setIsThinking(true);

    try {
      const response = await apiClient.post("query/", {
        query: userMessage.content,
        sme_id: smeId,
      });

      const {
        answer,
        intent,
        sql_generated,
        confidence,
        latency_ms,
        follow_up,
      } = response.data;

      const agentMessage = {
        id: Date.now() + 1,
        role: "agent",
        content: answer || "I couldn't generate a response.",
        metadata: {
          intent,
          sql_generated,
          confidence,
          latency_ms,
          follow_up,
        },
      };
      setMessages((prev) => [...prev, agentMessage]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "agent",
          content:
            error.response?.data?.error ||
            "Connection error. Ensure the backend is running.",
          metadata: { intent: "error" },
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-[650px] bg-white/50 dark:bg-gray-900/60 backdrop-blur-2xl border border-gray-200 dark:border-gray-800 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] overflow-hidden transition-all duration-300">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-white/40 dark:bg-gray-800/40 backdrop-blur flex justify-between items-center z-10">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse"></div>
          <h2 className="font-bold text-gray-800 dark:text-gray-100">
            AI Analyst
          </h2>
          <span className="text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 px-2 py-0.5 rounded-md mix-blend-multiply dark:mix-blend-lighten">
            v1.0 (GPT/Haiku)
          </span>
        </div>
      </div>

      {/* Message Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 scroll-smooth custom-scrollbar"
      >
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {isThinking && (
          <div className="flex w-full justify-start animate-fade-in-up">
            <div className="flex items-end gap-4">
              <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800">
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
              </div>
              <div className="px-5 py-4 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-3xl shadow-sm rounded-tl-sm flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce"
                  style={{ animationDelay: "0ms" }}
                ></span>
                <span
                  className="w-2 h-2 rounded-full bg-purple-400 animate-bounce"
                  style={{ animationDelay: "150ms" }}
                ></span>
                <span
                  className="w-2 h-2 rounded-full bg-pink-400 animate-bounce"
                  style={{ animationDelay: "300ms" }}
                ></span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white/80 dark:bg-gray-900/80 border-t border-gray-100 dark:border-gray-800">
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isThinking}
            placeholder={
              isThinking
                ? "Agent is reasoning..."
                : "Ask your business questions..."
            }
            className="w-full bg-gray-100/50 dark:bg-gray-800/80 border border-transparent focus:border-purple-300 dark:focus:border-purple-700 text-gray-800 dark:text-gray-200 text-base rounded-2xl pl-6 pr-14 py-4 focus:outline-none focus:ring-4 focus:ring-purple-500/10 transition-all font-medium placeholder-gray-400"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isThinking}
            className={`absolute right-2 p-2.5 rounded-xl flex items-center justify-center transition-all duration-300
              ${
                !inputText.trim() || isThinking
                  ? "bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/30"
              }`}
          >
            <svg
              className="w-5 h-5 ml-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              ></path>
            </svg>
          </button>
        </form>
        <p className="text-center text-[11px] text-gray-400 dark:text-gray-500 mt-3 font-medium tracking-wide">
          Agentic RAG queries might take 3-5 seconds depending on document size.
          Text-to-SQL is near-instant.
        </p>
      </div>
    </div>
  );
};

export default ChatWindow;
