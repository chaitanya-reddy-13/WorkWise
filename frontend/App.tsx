import React, { useState } from 'react';
import { MessageSquare, FileText, Box, Mic, Settings, Menu, X, UserCircle, Wifi, Database } from 'lucide-react';
import { ViewState } from './types';
import { ChatView } from './views/ChatView';
import { DocumentsView } from './views/DocumentsView';
import { DigitalTwinView } from './views/DigitalTwinView';
import { VoiceView } from './views/VoiceView';
import { SettingsView } from './views/SettingsView';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.CHAT);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { id: ViewState.CHAT, label: 'Chat Assistant', icon: MessageSquare },
    { id: ViewState.DOCUMENTS, label: 'Documents', icon: FileText },
    { id: ViewState.DIGITAL_TWIN, label: 'Digital Twin', icon: Box },
    { id: ViewState.VOICE, label: 'Voice & PTT', icon: Mic },
    { id: ViewState.SETTINGS, label: 'Settings', icon: Settings },
  ];

  const renderView = () => {
    switch (currentView) {
      case ViewState.CHAT: return <ChatView />;
      case ViewState.DOCUMENTS: return <DocumentsView />;
      case ViewState.DIGITAL_TWIN: return <DigitalTwinView />;
      case ViewState.VOICE: return <VoiceView />;
      case ViewState.SETTINGS: return <SettingsView />;
      default: return <ChatView />;
    }
  };

  const getTitle = () => {
    switch (currentView) {
        case ViewState.CHAT: return 'AI Assistant';
        case ViewState.DOCUMENTS: return 'Knowledge Base';
        case ViewState.DIGITAL_TWIN: return 'Real-time Digital Twin';
        case ViewState.VOICE: return 'Voice Command';
        case ViewState.SETTINGS: return 'System Configuration';
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static flex flex-col
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 flex items-center gap-3 border-b border-slate-100 dark:border-slate-700">
          <div className="h-8 w-8 bg-industrial-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
            C
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-800 dark:text-white">WorkWise.ai</span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setCurrentView(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors
                ${currentView === item.id 
                  ? 'bg-industrial-50 text-industrial-700 dark:bg-industrial-900/20 dark:text-industrial-400' 
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}
              `}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3 px-2">
            <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500">
                <UserCircle className="h-8 w-8" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Alex Chen</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Shift Supervisor</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-xl font-semibold text-slate-800 dark:text-white">{getTitle()}</h1>
          </div>
          
          <div className="flex items-center gap-4">
             {/* Env Badge */}
             <div className="hidden md:flex items-center px-3 py-1 bg-slate-100 dark:bg-slate-700 rounded-full text-xs font-medium text-slate-600 dark:text-slate-300">
                Plant A – Line 3
             </div>
             
             {/* Status Pills */}
             <div className="hidden lg:flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                    <span className="text-[10px] font-bold text-green-700 dark:text-green-400 uppercase">System Online</span>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                    <Database className="h-3 w-3 text-blue-500" />
                    <span className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase">Pinecone</span>
                </div>
             </div>
          </div>
        </header>

        {/* View Container */}
        <div className="flex-1 overflow-auto p-4 lg:p-6 relative">
          {renderView()}
        </div>
      </main>
    </div>
  );
};

export default App;
