import { Sparkles } from "lucide-react";
import MarkdownMessage from "./MarkdownMessage";
import MessageMetadata from "./MessageMetadata";

const MessageBubble = ({ message, onFollowUpClick }) => {
  const isUser = message.role === "user";

  return (
    <div className={`flex w-full animate-fade-in mb-6 ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`flex w-full ${isUser ? "max-w-[85%] sm:max-w-[75%] flex-row-reverse" : "max-w-full flex-row"} gap-3.5`}
      >
        {!isUser && (
          <div
            className="flex-shrink-0 w-8 h-8 rounded-full border flex items-center justify-center mt-1 text-emerald-400"
            style={{ background: 'var(--sidebar)', borderColor: 'var(--border)' }}
            aria-hidden="true"
          >
            <Sparkles className="w-4 h-4" />
          </div>
        )}

        <div className={`flex flex-col gap-2 ${isUser ? "items-end w-full" : "w-full min-w-0"}`}>
          {isUser ? (
            <div className="px-5 py-3 rounded-2xl rounded-tr-sm inline-block"
                 style={{ background: 'var(--surface-hover)', color: 'var(--text-primary)' }}>
              <p className="sr-only">You said:</p>
              <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words font-medium">
                {message.content}
              </p>
            </div>
          ) : (
            <div className="w-full pt-1" style={{ color: 'var(--text-primary)' }}>
              <p className="sr-only">Assistant replied:</p>
              <MarkdownMessage content={message.content} />
            </div>
          )}

          {!isUser && message.metadata && (
            <MessageMetadata metadata={message.metadata} onFollowUpClick={onFollowUpClick} />
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
