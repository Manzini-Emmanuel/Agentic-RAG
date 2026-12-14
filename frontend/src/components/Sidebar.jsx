import { MessageSquare } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Sidebar = ({ sessions = [], currentSessionId, onSelectSession, onNewSession }) => {
  const { user } = useAuth();
  const displayName = user?.username || "Signed in";

  return (
    <div className="w-[260px] h-full flex flex-col p-4 flex-shrink-0 border-r"
         style={{ background: 'var(--sidebar)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
      <div className="flex items-center gap-3 px-2 py-4 mb-6">
        <div
          className="w-8 h-8 rounded-md bg-[#2c7eff] text-white flex items-center justify-center font-bold text-xl"
          aria-hidden="true"
        >
          *
        </div>
        <span className="text-xl font-medium tracking-wide">SME Agent</span>
      </div>

      <button
        onClick={onNewSession}
        aria-keyshortcuts="Control+I"
        className="flex items-center justify-between w-full min-h-11 px-4 py-3 rounded-full border transition-colors mb-6 group cursor-pointer"
        style={{ background: 'var(--badge-bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
        onMouseLeave={e => e.currentTarget.style.background = 'var(--badge-bg)'}
      >
        <span className="text-sm font-medium">New Thread</span>
        <span className="hidden md:flex items-center gap-2 opacity-60 group-hover:opacity-100 transition-opacity" aria-hidden="true">
          <kbd className="text-xs border px-1.5 py-0.5 rounded font-sans" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>Ctrl</kbd>
          <kbd className="text-xs border px-1.5 py-0.5 rounded font-sans" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>I</kbd>
        </span>
      </button>

      <nav aria-label="Chat history" className="flex-1 overflow-y-auto no-scrollbar">
        <h2 className="px-3 py-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Recent chats
        </h2>
        {sessions.length === 0 ? (
          <p className="px-3 py-2 text-sm" style={{ color: 'var(--text-muted)' }}>No chats yet. Ask a question to start one.</p>
        ) : (
          <ul className="space-y-1">
            {sessions.map((session) => {
              const isCurrent = currentSessionId === session.id;
              return (
                <li key={session.id}>
                  <button
                    onClick={() => onSelectSession(session.id)}
                    aria-current={isCurrent ? "true" : undefined}
                    className="flex items-center gap-3 px-3 py-2.5 min-h-11 rounded-lg w-full text-left transition-colors cursor-pointer"
                    style={{
                      background: isCurrent ? 'var(--surface-hover)' : 'transparent',
                      color: isCurrent ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                    onMouseEnter={e => { if (!isCurrent) e.currentTarget.style.background = 'var(--surface-hover)'; }}
                    onMouseLeave={e => { if (!isCurrent) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <MessageSquare className="w-4 h-4 opacity-70 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-medium truncate">
                      {session.title || "Untitled chat"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      <div className="mt-auto pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3 px-2 py-2 w-full">
          <div
            className="w-8 h-8 rounded-full border flex items-center justify-center text-sm font-semibold uppercase"
            style={{ background: 'var(--surface-hover)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            aria-hidden="true"
          >
            {displayName.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{displayName}</p>
            {user?.sme?.name && (
              <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user.sme.name}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
