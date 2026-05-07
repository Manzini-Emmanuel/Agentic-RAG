import React from "react";
import DocumentUpload from "./components/DocumentUpload";
import ChatWindow from "./components/ChatWindow";

function App() {
  return (
    <div className="min-h-screen bg-[#f8f9fc] dark:bg-gray-950 font-sans selection:bg-purple-500/30 pb-20">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 dark:bg-gray-900/80 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <svg
                  className="w-5 h-5 text-white"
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
              <span className="text-xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 tracking-tight">
                SME Agent
              </span>
            </div>
            <div className="hidden md:flex space-x-10 text-[15px] font-semibold">
              <span className="text-gray-900 dark:text-gray-100 border-b-2 border-indigo-500 pb-1 cursor-pointer tracking-wide">
                Workspace
              </span>
              <a
                href="#"
                className="text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors tracking-wide"
              >
                Documentation
              </a>
              <a
                href="#"
                className="text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors tracking-wide"
              >
                Settings
              </a>
            </div>
            <div className="flex items-center gap-4">
              <button className="hidden sm:block text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-indigo-600 transition-colors">
                Sign Out
              </button>
              <div className="w-9 h-9 rounded-full bg-white dark:bg-gray-800 border-2 border-indigo-100 dark:border-gray-700 shadow-sm overflow-hidden cursor-pointer hover:border-indigo-300 transition-colors">
                <img
                  src={`https://api.dicebear.com/7.x/notionists/svg?seed=Felix`}
                  alt="avatar"
                />
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col mb-12 animate-fade-in-up">
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-gray-900 dark:text-white mb-3">
            Autonomous{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-500">
              Business Analyst
            </span>
          </h1>
          <p className="max-w-2xl text-[17px] text-gray-500 dark:text-gray-400 font-medium leading-relaxed">
            Upload policies and ledgers natively, or query your structured SQL
            database instantly in plain English.
          </p>
        </div>

        {/* Dashboard Grid Container */}
        <div
          className="grid grid-cols-1 lg:grid-cols-[1.1fr_1.4fr] gap-8 xl:gap-12 animate-fade-in-up"
          style={{ animationDelay: "100ms" }}
        >
          {/* Left Column: Context / Upload */}
          <div className="flex flex-col gap-8">
            <DocumentUpload />

            {/* Feature Cards below uploader */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                {
                  title: "Secure Indexing",
                  desc: "Vectors stored locally spanning PDF / CSV using MiniLM-L6 context algorithms.",
                },
                {
                  title: "Instant SQL",
                  desc: "Direct AST-validated natural language querying for extreme safety.",
                },
              ].map((feature, i) => (
                <div
                  key={i}
                  className="p-6 bg-white border border-gray-100 dark:bg-gray-900/50 dark:border-gray-800/80 rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] hover:shadow-lg transition-all group"
                >
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center mb-4 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 group-hover:-rotate-3 transition-transform shadow-inner">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      ></path>
                    </svg>
                  </div>
                  <h3 className="text-[16px] font-bold text-gray-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 text-[13px] font-medium leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Chat Window */}
          <div className="h-full">
            <ChatWindow />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
