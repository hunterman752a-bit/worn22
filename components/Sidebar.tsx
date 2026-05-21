import React from 'react';
import { ChatSession } from '../types';
import { Icons } from './Icon';

interface SidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  onOpenSettings: () => void;
  isOpen: boolean;
  onToggleSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onOpenSettings,
  isOpen,
  onToggleSidebar
}) => {
  const [deferredPrompt, setDeferredPrompt] = React.useState<any>(null);

  React.useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={`fixed inset-0 bg-black/80 z-20 md:hidden backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onToggleSidebar}
      />

      {/* Sidebar Container */}
      <div className={`
        fixed inset-y-0 left-0 z-30 w-72 bg-surface border-r border-white/5 transform transition-transform duration-300 ease-in-out flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Header */}
        <div className="p-4 shrink-0">
          <button
            onClick={() => {
              onNewChat();
              if (window.innerWidth < 768) onToggleSidebar();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white transition-all rounded-lg bg-primary hover:bg-red-500 active:scale-95 shadow-lg shadow-red-900/20"
          >
            <Icons.Plus size={18} />
            <span>New Chat</span>
          </button>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          <h3 className="px-3 text-[10px] font-semibold text-muted uppercase tracking-widest mb-2 font-mono">History</h3>
          {sessions.length === 0 ? (
            <div className="px-3 py-4 text-sm text-muted text-center opacity-60">
              No active sessions.
            </div>
          ) : (
            sessions.sort((a,b) => b.updatedAt - a.updatedAt).map((session) => (
              <div
                key={session.id}
                onClick={() => {
                  onSelectSession(session.id);
                  if (window.innerWidth < 768) onToggleSidebar();
                }}
                className={`
                  group flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer transition-colors text-sm font-medium
                  ${currentSessionId === session.id 
                    ? 'bg-secondary text-white border border-white/5' 
                    : 'text-gray-400 hover:bg-white/5 hover:text-gray-200 border border-transparent'}
                `}
              >
                <Icons.MessageSquare size={16} className={currentSessionId === session.id ? 'text-primary' : 'text-gray-600'} />
                <span className="flex-1 truncate">{session.title}</span>
                <button
                  onClick={(e) => onDeleteSession(session.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 hover:text-red-400 rounded transition-all"
                  title="Delete Chat"
                >
                  <Icons.Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/5 shrink-0 space-y-2">
          {deferredPrompt && (
            <button
              onClick={handleInstallClick}
              className="flex items-center gap-3 w-full px-3 py-2 text-sm text-primary hover:text-white hover:bg-primary/10 rounded-lg transition-colors"
            >
              <Icons.Download size={18} />
              <span>Install App</span>
            </button>
          )}
          <button
            onClick={() => {
              onOpenSettings();
              if (window.innerWidth < 768) onToggleSidebar();
            }}
            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
          >
            <Icons.Settings size={18} />
            <span>System Config</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;