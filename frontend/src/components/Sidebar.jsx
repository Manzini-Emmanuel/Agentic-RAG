import React from "react";

const Sidebar = ({ sessions = [], currentSessionId, onSelectSession, onNewSession }) => {
  return (
    <div className="w-[260px] h-screen bg-[#202222] border-r border-[#2D2F2F] flex flex-col p-4 flex-shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-3 px-2 py-4 mb-6">
        <div className="w-8 h-8 rounded-md bg-white text-black flex items-center justify-center font-bold text-xl">
          *
        </div>
        <span className="text-xl font-medium tracking-wide">SME Agent</span>
      </div>

      {/* New Thread Button */}
      <button 
        onClick={onNewSession}
        className="flex items-center justify-between w-full px-4 py-3 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition-colors mb-6 group"
      >
        <span className="text-sm font-medium">New Thread</span>
        <div className="flex items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
          <span className="text-xs border border-white/20 px-1.5 py-0.5 rounded text-white/70">Ctrl</span>
          <span className="text-xs border border-white/20 px-1.5 py-0.5 rounded text-white/70">I</span>
        </div>
      </button>

      {/* Navigation Links / Chat History */}
      <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
        <div className="px-3 py-2 text-xs font-semibold text-white/40 uppercase tracking-wider">
            Recent Chats
        </div>
        {sessions.length === 0 ? (
            <div className="px-3 py-2 text-sm text-white/40">No recent chats</div>
        ) : (
            sessions.map((session) => (
                <button 
                    key={session.id}
                    onClick={() => onSelectSession(session.id)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg w-full text-left transition-colors ${
                        currentSessionId === session.id 
                            ? 'bg-[#2B2D2D] text-white' 
                            : 'text-white/60 hover:bg-[#2B2D2D] hover:text-white'
                    }`}
                >
                    <svg className="w-4 h-4 opacity-70 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                    <span className="text-sm font-medium truncate">
                        {session.title || 'Untitled Chat'}
                    </span>
                </button>
            ))
        )}
      </nav>

      {/* User Area */}
      <div className="mt-auto pt-4 border-t border-[#2D2F2F]">
        <button className="flex items-center gap-3 px-2 py-2 w-full hover:bg-[#2B2D2D] rounded-lg transition-colors">
          <div className="w-8 h-8 rounded-full bg-indigo-500 overflow-hidden">
            <img src="https://api.dicebear.com/7.x/notionists/svg?seed=Felix" alt="user" />
          </div>
          <span className="text-sm font-medium text-white/80">User Profile</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
