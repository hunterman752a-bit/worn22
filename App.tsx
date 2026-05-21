import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import SettingsModal from './components/SettingsModal';
import { ChatSession, Message, AppSettings, DEFAULT_SETTINGS, Attachment } from './types';
import { streamChatResponse, generateTitle } from './services/geminiService';

// Actually, just writing a simple UUID helper here to avoid import errors if uuid isn't pre-installed in the environment
const generateId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

const STORAGE_KEY_SESSIONS = 'dotgpt_sessions';
const STORAGE_KEY_SETTINGS = 'dotgpt_settings';

const App: React.FC = () => {
  // State
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  // Default sidebar open on larger screens, closed on mobile (handled by CSS query mostly, but we set explicit state)
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 768);
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Initialize with DEFAULT_SETTINGS which now includes temperature, etc.
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Load from LocalStorage on mount
  useEffect(() => {
    const savedSessions = localStorage.getItem(STORAGE_KEY_SESSIONS);
    const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);

    if (savedSessions) {
      try {
        setSessions(JSON.parse(savedSessions));
      } catch (e) {
        console.error("Failed to parse sessions", e);
      }
    }

    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        // Merge with defaults to ensure new fields (temperature, etc) exist if loading old data
        setSettings(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error("Failed to parse settings", e);
      }
    }
  }, []);

  // Persist to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }, [settings]);

  // Derived state
  const currentSession = sessions.find(s => s.id === currentSessionId);
  const currentMessages = currentSession ? currentSession.messages : [];

  // Handlers
  const handleNewChat = useCallback(() => {
    const newSession: ChatSession = {
      id: generateId(),
      title: 'New Chat',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
  }, []);

  const handleSelectSession = (id: string) => {
    setCurrentSessionId(id);
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) {
      setCurrentSessionId(null);
    }
  };

  const handleSendMessage = async (content: string, attachments: Attachment[]) => {
    if (!content.trim() && attachments.length === 0) return;

    // Ensure we have a session
    let sessionId = currentSessionId;
    let sessionList = sessions;
    
    if (!sessionId) {
      const newSession: ChatSession = {
        id: generateId(),
        title: 'New Chat',
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      sessionId = newSession.id;
      sessionList = [newSession, ...sessions];
      setSessions(sessionList);
      setCurrentSessionId(sessionId);
    }

    const newMessage: Message = {
      id: generateId(),
      role: 'user',
      content: content,
      attachments: attachments,
      timestamp: Date.now()
    };

    // Optimistic update
    setSessions(prev => prev.map(s => 
      s.id === sessionId 
        ? { ...s, messages: [...s.messages, newMessage], updatedAt: Date.now() } 
        : s
    ));

    setIsLoading(true);

    try {
      // Prepare history (excluding current message)
      const currentSess = sessionList.find(s => s.id === sessionId);
      const history = currentSess ? currentSess.messages : [];

      // Create a placeholder for the AI response
      const aiMsgId = generateId();
      let accumulatedResponse = "";
      let lastUpdateTimestamp = 0;

      // Add placeholder immediately so UI shows loading state in the correct spot if needed, 
      // but strictly we just wait for chunks
      setSessions(prev => prev.map(s => 
        s.id === sessionId 
          ? { 
              ...s, 
              messages: [...s.messages, { id: aiMsgId, role: 'model', content: '', timestamp: Date.now() }] 
            } 
          : s
      ));

      await streamChatResponse(
        history, 
        content,
        attachments, 
        settings, // Pass full settings object now
        (chunk) => {
          accumulatedResponse += chunk;
          
          // Throttle updates to ~30fps (33ms) to prevent React render blocking on high-speed streams
          const now = Date.now();
          if (now - lastUpdateTimestamp > 33) {
            lastUpdateTimestamp = now;
            setSessions(prev => prev.map(s => 
              s.id === sessionId 
                ? {
                    ...s,
                    messages: s.messages.map(msg => 
                      msg.id === aiMsgId ? { ...msg, content: accumulatedResponse } : msg
                    )
                  }
                : s
            ));
          }
        }
      );

      // Final update to ensure full content is rendered
      setSessions(prev => prev.map(s => 
        s.id === sessionId 
          ? {
              ...s,
              messages: s.messages.map(msg => 
                msg.id === aiMsgId ? { ...msg, content: accumulatedResponse } : msg
              )
            }
          : s
      ));

      // Generate Title if it's the first message interaction
      if (history.length === 0) {
        generateTitle(content).then(title => {
          setSessions(prev => prev.map(s => 
            s.id === sessionId ? { ...s, title } : s
          ));
        });
      }

    } catch (error) {
      console.error("Chat error", error);
      // Add error message
      const errorMsgId = generateId();
      setSessions(prev => prev.map(s => 
        s.id === sessionId 
          ? {
              ...s,
              messages: s.messages.filter(m => m.role === 'model' && !m.content).concat({ // remove empty placeholder
                id: errorMsgId,
                role: 'model',
                content: "I'm sorry, I encountered an error. Please try again.",
                isError: true,
                timestamp: Date.now()
              })
            }
          : s
      ));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-text font-sans selection:bg-primary/30">
      <Sidebar 
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />
      
      <main className="flex-1 h-full relative">
        <ChatInterface 
          messages={currentMessages}
          isLoading={isLoading}
          onSendMessage={handleSendMessage}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isSidebarOpen={isSidebarOpen}
          settings={settings}
          onUpdateSettings={setSettings}
        />
      </main>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={setSettings}
      />
    </div>
  );
};

export default App;