import React, { useState, useEffect } from "react";
import apiClient from "../api/client";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import { useAuth } from "../context/AuthContext";

function ChatApp() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);

  const fetchSessions = async () => {
    try {
      const response = await apiClient.get("chat/sessions/");
      setSessions(response.data);
    } catch (error) {
      console.error("Failed to fetch sessions", error);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleNewSession = () => {
      setCurrentSessionId(null);
  };

  const handleSelectSession = (id) => {
      setCurrentSessionId(id);
  };

  return (
    <div className="flex h-screen w-full bg-[#191A1A] text-white overflow-hidden font-sans selection:bg-purple-500/30">
      {/* Sidebar - hidden on mobile, toggleable on desktop */}
      <div className={`hidden md:block transition-all duration-300 ${isSidebarOpen ? 'w-[260px]' : 'w-0 overflow-hidden'}`}>
        <Sidebar 
            sessions={sessions} 
            currentSessionId={currentSessionId}
            onSelectSession={handleSelectSession}
            onNewSession={handleNewSession}
        />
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
          
          <div className="pointer-events-auto flex items-center space-x-3">
            {(user?.is_staff || user?.is_superuser || user?.role === 'admin' || user?.role === 'manager') && (
                <a 
                    href="/admin/users" 
                    className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                >
                    Admin Console
                </a>
            )}
            <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-white/80 capitalize">
                {user?.role || (user?.is_superuser ? 'Admin' : (user?.is_staff ? 'Manager' : 'Staff'))}
            </span>
            <span className="text-sm text-white/90 font-medium">{user?.username}</span>
            <button 
                onClick={logout}
                className="px-4 py-1.5 bg-white/10 hover:bg-white/20 text-xs font-medium rounded-full transition-colors backdrop-blur-sm border border-white/5 cursor-pointer"
            >
                Sign Out
            </button>
          </div>
        </div>

        {/* Central Chat Interface */}
        <div className="flex-1 flex justify-center w-full h-full pt-16 pb-6 px-4">
          <div className="w-full max-w-4xl h-full">
            <ChatWindow 
                sessionId={currentSessionId} 
                onSessionCreated={(newId) => {
                    setCurrentSessionId(newId);
                    fetchSessions();
                }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default ChatApp;

