import React from "react";

const Sidebar = () => {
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
      <button className="flex items-center justify-between w-full px-4 py-3 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition-colors mb-6 group">
        <span className="text-sm font-medium">New Thread</span>
        <div className="flex items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
          <span className="text-xs border border-white/20 px-1.5 py-0.5 rounded text-white/70">Ctrl</span>
          <span className="text-xs border border-white/20 px-1.5 py-0.5 rounded text-white/70">I</span>
        </div>
      </button>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1">
        <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#2B2D2D] text-white">
          <svg className="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span className="text-sm font-medium">Home</span>
        </a>
        <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-white/60 hover:bg-[#2B2D2D] hover:text-white transition-colors">
          <svg className="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <span className="text-sm font-medium">Library</span>
        </a>
        <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-white/60 hover:bg-[#2B2D2D] hover:text-white transition-colors">
          <svg className="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <span className="text-sm font-medium">Discover</span>
        </a>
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
