import { useState, useRef, useEffect } from "react";
import MessageBubble from "./MessageBubble";
import apiClient from "../api/client";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";

const EXAMPLE_PROMPTS = [
  "Summarise the key points in our uploaded documents",
  "What were our total sales this month?",
  "Which products sold the most?",
];

const ChatWindow = ({ sessionId, onSessionCreated }) => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (sessionId) {
        fetchSessionMessages();
    } else {
        setMessages([]);
    }
  }, [sessionId]);

  const fetchSessionMessages = async () => {
      try {
          const response = await apiClient.get(`chat/sessions/${sessionId}/`);
          setMessages(response.data.messages || []);
      } catch (error) {
          console.error("Failed to fetch messages", error);
      }
  };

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
      let currentSessionId = sessionId;
      
      // If no session exists, create one first
      if (!currentSessionId) {
          // The server attaches the signed-in user's business to the session.
          const sessionRes = await apiClient.post("chat/sessions/", {
              title: userMessage.content.substring(0, 50),
          });
          currentSessionId = sessionRes.data.id;
          if (onSessionCreated) onSessionCreated(currentSessionId);
      }

      // Send the message
      const response = await apiClient.post(`chat/sessions/${currentSessionId}/message/`, {
        query: userMessage.content,
      });

      const {
        assistant_message,
        result
      } = response.data;

      const agentMessage = {
        id: assistant_message.id,
        role: "assistant",
        content: assistant_message.content || "I couldn't generate a response.",
        metadata: {
          intent: result?.intent,
          sql_generated: result?.sql_generated,
          sources: result?.sources,
          confidence: result?.confidence,
          latency_ms: result?.latency_ms,
          follow_up: result?.follow_up,
        },
      };
      setMessages((prev) => [...prev, agentMessage]);

    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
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
    <div className="flex-1 flex flex-col h-full bg-[#191A1A] text-white relative overflow-hidden">
      {hasMessages ? (
        /* Conversation view: messages scroll above a floating input bar */
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-1 sm:px-4 pb-32 pt-10 no-scrollbar"
        >
          <div className="max-w-3xl mx-auto flex flex-col gap-6">
            {messages.map((msg) => (
              <MessageBubble 
                key={msg.id} 
                message={msg} 
                onFollowUpClick={(suggestion) => setInputText(suggestion)} 
              />
            ))}
            
            {isThinking && (
              <div className="flex w-full justify-start animate-fade-in" role="status">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#202222] border border-[#2D2F2F] flex items-center justify-center text-[#2c7eff]">
                    <Spinner size="sm" />
                  </div>
                  <div className="flex items-center gap-2 [--radius:1.2rem]">
                    <Badge variant="outline" className="border-[#2c7eff]/30 bg-[#2c7eff]/10 text-white/90 gap-1.5 py-1 px-3">
                      <Spinner data-icon="inline-start" className="text-[#2c7eff]" />
                      Thinking &amp; analyzing knowledge...
                    </Badge>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Empty state: title above the centred input bar */
        <div className="flex-1 flex flex-col items-center justify-center pb-56 px-4 text-center">
          <h1 className="text-3xl sm:text-4xl font-serif tracking-tight mb-6">SME Agent</h1>
          <p className="text-white/60 text-sm sm:text-base max-w-md">
            Ask about your documents or your sales figures. Every answer shows where it came from.
          </p>
        </div>
      )}

      {/* Input Bar Area */}
      <div className={`absolute left-0 right-0 px-1 sm:px-4 transition-all duration-500 ease-in-out ${hasMessages ? 'bottom-0 bg-gradient-to-t from-[#191A1A] via-[#191A1A] to-transparent pt-10 pb-2 sm:pb-6' : 'bottom-1/2 translate-y-1/2'}`}>
        <div className="max-w-3xl mx-auto">
          <form 
            onSubmit={handleSubmit} 
            className="w-full bg-[#202222] border border-[#2D2F2F] focus-within:border-blue-400/60 rounded-[24px] shadow-lg transition-colors"
          >
            <div className="flex flex-col">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isThinking}
                placeholder="Ask about your documents or sales data"
                aria-label="Message"
                className="w-full bg-transparent text-white text-base sm:text-lg px-4 sm:px-6 pt-5 pb-3 focus:outline-none placeholder-white/50"
              />
              <div className="flex items-center justify-between px-3 pb-3">
                <p className="hidden sm:block px-3 text-xs text-white/60">
                  Answers draw on your uploaded documents and business data.
                </p>

                <button
                  type="submit"
                  aria-label="Send message"
                  disabled={!inputText.trim() || isThinking}
                  className={`ml-auto w-11 h-11 rounded-full flex items-center justify-center transition-colors
                    ${
                      !inputText.trim() || isThinking
                        ? "bg-white/10 text-white/30 cursor-not-allowed"
                        : "bg-white text-black hover:bg-white/90"
                    }`}
                >
                  {isThinking ? (
                    <Spinner size="sm" className="text-white/60" />
                  ) : (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M14 5l7 7m0 0l-7 7m7-7H3"
                      ></path>
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </form>

          {!hasMessages && (
            <div className="mt-4">
              <p className="text-xs text-white/60 mb-2 px-1">Try asking</p>
              <ul className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((prompt) => (
                  <li key={prompt}>
                    <button
                      type="button"
                      onClick={() => {
                        setInputText(prompt);
                        inputRef.current?.focus();
                      }}
                      className="px-3.5 py-2 min-h-11 border border-[#2D2F2F] bg-[#202222] hover:bg-[#2B2D2D] hover:border-white/20 rounded-full text-[13px] text-white/80 hover:text-white transition-colors cursor-pointer text-left"
                    >
                      {prompt}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
