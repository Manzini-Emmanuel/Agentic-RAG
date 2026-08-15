import React, { useState, useRef, useEffect } from "react";
import MessageBubble from "./MessageBubble";
import DocumentUpload from "./DocumentUpload";
import apiClient from "../api/client";

const ChatWindow = () => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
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

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col w-full h-full relative">
      {/* Messages Area - only show if there are messages */}
      {hasMessages ? (
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 pb-32 pt-10 no-scrollbar"
        >
          <div className="max-w-3xl mx-auto flex flex-col gap-6">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            
            {isThinking && (
              <div className="flex w-full justify-start animate-fade-in">
                <div className="flex items-center gap-3 text-white/50">
                  <div className="w-8 h-8 rounded-full bg-[#202222] border border-[#2D2F2F] flex items-center justify-center">
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </div>
                  <span className="text-sm">Thinking...</span>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Empty State / Center Logo */
        <div className="flex-1 flex flex-col items-center justify-center pb-40">
          <h1 className="text-4xl font-serif tracking-tight mb-8">SME Agent</h1>
        </div>
      )}

      {/* Input Bar Area */}
      <div className={`absolute left-0 right-0 px-4 transition-all duration-500 ease-in-out ${hasMessages ? 'bottom-0 bg-gradient-to-t from-[#191A1A] via-[#191A1A] to-transparent pt-10 pb-6' : 'bottom-1/2 translate-y-1/2'}`}>
        <div className="max-w-3xl mx-auto">
          {/* Document Upload Modal / Dropdown */}
          {showUpload && (
            <div className="absolute bottom-full mb-4 left-0 w-full z-50">
               <div className="bg-[#202222] border border-[#2D2F2F] rounded-2xl shadow-2xl p-2 relative">
                  <button 
                    onClick={() => setShowUpload(false)}
                    className="absolute top-4 right-4 text-white/50 hover:text-white z-10"
                  >
                    ✕
                  </button>
                  <DocumentUpload />
               </div>
            </div>
          )}

          <form 
            onSubmit={handleSubmit} 
            className="w-full bg-[#202222] border border-[#2D2F2F] focus-within:border-[#3D3F3F] rounded-[24px] shadow-lg transition-all"
          >
            <div className="flex flex-col">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isThinking}
                placeholder="Ask anything..."
                className="w-full bg-transparent text-white text-lg px-6 pt-5 pb-3 focus:outline-none placeholder-white/40"
              />
              <div className="flex items-center justify-between px-3 pb-3">
                <div className="flex items-center gap-2">
                  <button 
                    type="button" 
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/5 text-white/60 hover:text-white transition-colors text-sm font-medium"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    Focus
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setShowUpload(!showUpload)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-colors text-sm font-medium ${showUpload ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-white/60 hover:text-white'}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    Attach
                  </button>
                </div>
                
                <button
                  type="submit"
                  disabled={!inputText.trim() || isThinking}
                  className={`p-2 rounded-full flex items-center justify-center transition-colors
                    ${
                      !inputText.trim() || isThinking
                        ? "bg-white/10 text-white/30 cursor-not-allowed"
                        : "bg-white text-black hover:bg-white/90"
                    }`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.5"
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                    ></path>
                  </svg>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;

