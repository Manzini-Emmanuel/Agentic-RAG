import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import apiClient from "../api/client";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";

const DESKTOP_QUERY = "(min-width: 768px)";
const isDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;

function ChatApp() {
  // Open by default on desktop; on phones the sidebar is a drawer that starts closed.
  const [isSidebarOpen, setIsSidebarOpen] = useState(isDesktop);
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

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
        e.preventDefault();
        setCurrentSessionId(null);
      }
      // Escape closes the drawer on phones
      if (e.key === "Escape" && !isDesktop()) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const closeDrawerOnPhone = () => {
    if (!isDesktop()) setIsSidebarOpen(false);
  };

  const handleNewSession = () => {
    setCurrentSessionId(null);
    closeDrawerOnPhone();
  };

  const handleSelectSession = (id) => {
    setCurrentSessionId(id);
    closeDrawerOnPhone();
  };

  const isAdmin =
    user?.is_staff || user?.is_superuser || user?.role === "admin" || user?.role === "manager";

  return (
    <div className="flex h-dvh w-full overflow-hidden font-sans selection:bg-blue-500/30"
         style={{ background: 'var(--bg)', color: 'var(--text-primary)' }}>
      {/* Backdrop behind the drawer (phones only) */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar: slide-over drawer on phones, collapsible column from md up */}
      <div
        id="chat-sidebar"
        inert={!isSidebarOpen}
        className={`fixed inset-y-0 left-0 z-30 md:static md:z-auto transition-[transform,width] duration-300 ease-out md:overflow-hidden ${
          isSidebarOpen
            ? "translate-x-0 md:w-[260px]"
            : "-translate-x-full md:translate-x-0 md:w-0"
        }`}
      >
        <Sidebar
          sessions={sessions}
          currentSessionId={currentSessionId}
          onSelectSession={handleSelectSession}
          onNewSession={handleNewSession}
        />
      </div>

      <main className="flex-1 min-w-0 flex flex-col h-full relative">
        <header className="absolute top-0 left-0 w-full p-3 sm:p-4 flex items-center justify-between gap-2 z-10 pointer-events-none">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label={isSidebarOpen ? "Hide chat history" : "Show chat history"}
            aria-expanded={isSidebarOpen}
            aria-controls="chat-sidebar"
            className="p-2.5 text-white/60 hover:text-white pointer-events-auto transition-colors rounded-lg"
          >
            <Menu className="w-6 h-6" aria-hidden="true" />
          </button>

          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 min-w-0">
            <ThemeToggle />
            {isAdmin && (
              <Link
                to="/admin/users"
                className="px-3 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                Admin<span className="hidden sm:inline"> Console</span>
              </Link>
            )}
            <span className="hidden sm:inline text-xs px-2.5 py-1 rounded-full bg-white/10 text-white/80 capitalize">
              {user?.role || (user?.is_superuser ? "Admin" : user?.is_staff ? "Manager" : "Staff")}
            </span>
            <span className="hidden sm:inline text-sm text-white/90 font-medium truncate max-w-[10rem]">
              {user?.username}
            </span>
            <button
              onClick={logout}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-xs font-medium rounded-full transition-colors border border-white/5 cursor-pointer whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </header>

        <div className="flex-1 flex justify-center w-full min-h-0 pt-16 pb-4 sm:pb-6 px-3 sm:px-4">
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
