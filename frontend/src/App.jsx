import React, { useState } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  return (
    <div className="flex h-screen w-full bg-[#191A1A] text-white overflow-hidden font-sans selection:bg-purple-500/30">
      {/* Sidebar - hidden on mobile, toggleable on desktop */}
      <div className={`hidden md:block transition-all duration-300 ${isSidebarOpen ? 'w-[260px]' : 'w-0 overflow-hidden'}`}>
        <Sidebar />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full relative">
        {/* Top Header / Toggle */}
        <div className="absolute top-0 left-0 w-full p-4 flex items-center justify-between z-10 pointer-events-none">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 text-white/50 hover:text-white/80 pointer-events-auto transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          <div className="pointer-events-auto">
             <button className="px-4 py-2 bg-white/10 hover:bg-white/20 text-sm font-medium rounded-full transition-colors backdrop-blur-sm border border-white/5">
                Sign In
             </button>
          </div>
        </div>

        {/* Central Chat Interface */}
        <div className="flex-1 flex justify-center w-full h-full pt-16 pb-6 px-4">
          <div className="w-full max-w-4xl h-full">
            <ChatWindow />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

