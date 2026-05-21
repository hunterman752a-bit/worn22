import { motion, AnimatePresence } from 'motion/react';
import React, { useRef, useEffect, useState, memo } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import { Icons } from './Icon';
import { Message, Attachment, AppSettings } from '../types';

interface ChatInterfaceProps {
  messages: Message[];
  isLoading: boolean;
  onSendMessage: (content: string, attachments: Attachment[]) => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
}

const MODELS = [
  { id: 'deepseek-v4-flash', name: 'Worm v6 (DeepSeek Flash)' },
];

// --- Sub-Components ---

const CodeBlock = ({ inline, className, children, ...props }: any) => {
  const match = /language-(\w+)/.exec(className || '');
  const [copied, setCopied] = useState(false);
  const codeString = String(children).replace(/\n$/, '');

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!inline && match) {
    return (
      <div className="relative group rounded-lg overflow-hidden my-5 border border-red-500/20 bg-[#0a0a0a] shadow-lg shadow-red-900/10 w-full max-w-full font-mono">
        <div className="flex items-center justify-between px-4 py-2 bg-[#171717] border-b border-red-500/10 select-none">
          <span className="text-xs text-gray-400 font-bold lowercase flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-red-800"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-800"></span>
            <span className="ml-2 text-red-400 font-mono tracking-wide">{match[1]}</span>
          </span>
          <button 
            onClick={handleCopy}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 px-2 py-1 rounded-md"
          >
            {copied ? <Icons.Check size={14} className="text-red-400" /> : <Icons.Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <div className="text-sm w-full overflow-hidden">
          <SyntaxHighlighter
            style={vscDarkPlus}
            language={match[1]}
            PreTag="div"
            customStyle={{ margin: 0, padding: '1.25rem', background: 'transparent', maxWidth: '100%', overflowX: 'auto', fontFamily: 'JetBrains Mono, monospace', fontSize: '13px', lineHeight: '1.5' }}
            wrapLines={false} 
            wrapLongLines={false} 
            {...props}
          >
            {codeString}
          </SyntaxHighlighter>
        </div>
      </div>
    );
  } else if (!inline) {
    return (
       <code className="bg-red-500/10 text-red-300 border border-red-500/20 rounded px-1.5 py-0.5 text-[0.85em] font-mono break-words whitespace-normal font-medium" {...props}>
         {children}
       </code>
    );
  }

  return (
    <code className="bg-red-500/10 text-red-300 border border-red-500/20 rounded px-1.5 py-0.5 text-[0.85em] font-mono break-words whitespace-normal font-medium" {...props}>
      {children}
    </code>
  );
};

// Memoized Message Component
const ChatMessage = memo(({ msg, fontSize, isFullWidth, isLast, isLoading }: { msg: Message, fontSize: string, isFullWidth: boolean, isLast: boolean, isLoading: boolean }) => {
  
  const getFontSizeClass = () => {
    switch (fontSize) {
      case 'small': return 'text-sm';
      case 'large': return 'text-lg';
      default: return 'text-[15px]';
    }
  };

  const isThinking = isLast && isLoading && msg.role === 'model';
  const showTypingIndicator = isThinking && !msg.content;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
    >
      {/* Avatar */}
      <div className={`
        relative w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-1 overflow-hidden transition-all duration-500 group
        ${msg.role === 'user' 
          ? 'bg-zinc-800 border border-white/10 text-gray-400' 
          : 'bg-black border border-red-500/30 text-red-500 shadow-[0_0_15px_-3px_rgba(239,68,68,0.3)]'}
      `}>
        {msg.role === 'user' ? (
          <Icons.User size={18} />
        ) : (
          <>
            <div className="absolute inset-0 bg-red-600/10 animate-pulse"></div>
            <Icons.Bot size={20} className="relative z-10 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-red-600 rounded-full border-2 border-black animate-pulse"></div>
          </>
        )}
      </div>
      
      {/* Content Bubble */}
      <div className={`
        flex flex-col gap-1.5 min-w-0
        ${isFullWidth ? 'max-w-[95%]' : 'max-w-[90%] md:max-w-[85%]'}
        ${msg.role === 'user' ? 'items-end' : 'items-start'}
      `}>
        {msg.attachments && msg.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-1">
            {msg.attachments.map((att, idx) => (
              <div key={idx} className="relative group overflow-hidden rounded-xl border border-white/5 bg-zinc-900/50 backdrop-blur-md shadow-lg">
                  {att.mimeType.startsWith('image/') ? (
                    <img src={att.data} alt="attachment" className="h-32 w-auto object-cover hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="h-20 w-32 flex flex-col items-center justify-center gap-2 p-2 text-gray-400">
                      <Icons.FileText className="text-red-500" size={24} />
                      <span className="text-[10px] truncate max-w-full px-2 font-mono">{att.name}</span>
                    </div>
                  )}
              </div>
            ))}
          </div>
        )}

        <div className={`
          px-5 py-4 rounded-2xl shadow-sm break-words whitespace-pre-wrap ${getFontSizeClass()} w-full
          ${msg.role === 'user' 
            ? 'bg-zinc-900/80 backdrop-blur-xl text-white border border-white/10 rounded-tr-none shadow-2xl leading-relaxed font-normal tracking-wide' 
            : 'bg-black/20 backdrop-blur-sm text-gray-200 border border-transparent pl-0 pt-1 shadow-none'}
        `}>
          {msg.role === 'model' ? (
              <div className="relative">
                 {showTypingIndicator ? (
                    <div className="flex items-center gap-1.5 h-8 pl-1">
                        <span className="w-1.5 h-1.5 bg-red-600/80 rounded-full animate-bounce" style={{animationDelay: '0s'}}></span>
                        <span className="w-1.5 h-1.5 bg-red-600/80 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
                        <span className="w-1.5 h-1.5 bg-red-600/80 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></span>
                        <span className="text-[10px] text-zinc-600 font-mono ml-2 uppercase tracking-tighter opacity-70">Processing...</span>
                    </div>
                 ) : (
                    <div className="prose prose-invert max-w-none">
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                            code: CodeBlock,
                            p: ({children}) => <p className="mb-4 last:mb-0 leading-7 font-normal text-gray-300/90">{children}</p>,
                            h1: ({children}) => <h1 className="text-2xl font-bold text-white mt-10 mb-5 border-b border-red-500/30 pb-3 font-mono tracking-tight glow-text-sm">{children}</h1>,
                            h2: ({children}) => <h2 className="text-xl font-bold text-white mt-8 mb-4 font-mono tracking-tight flex items-center gap-3"><span className="text-red-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]">#</span>{children}</h2>,
                            h3: ({children}) => <h3 className="text-lg font-bold text-red-500/90 mt-6 mb-3 font-mono tracking-wide">{children}</h3>,
                            ul: ({children}) => <ul className="list-none pl-1 mb-4 space-y-2">{children}</ul>,
                            ol: ({children}) => <ol className="list-decimal pl-6 mb-4 space-y-2 marker:text-red-500/70 marker:font-mono">{children}</ol>,
                            li: ({children}) => (
                              <li className="relative pl-6 leading-7 flex items-start gap-2">
                                <span className="absolute left-0 top-[0.625rem] w-1.5 h-1.5 bg-red-600/40 rounded-sm rotate-45 border border-red-500/20"></span>
                                <div className="flex-1">{children}</div>
                              </li>
                            ),
                            blockquote: ({children}) => (
                              <blockquote className="border-l-2 border-red-600/30 pl-6 py-1 my-6 bg-red-600/5 rounded-r-lg text-gray-400 italic font-medium leading-relaxed shadow-inner border-y border-r border-white/5">
                                {children}
                              </blockquote>
                            ),
                            strong: ({children}) => <strong className="font-bold text-white/90 bg-red-500/5 px-1 rounded-sm">{children}</strong>,
                            em: ({children}) => <em className="text-zinc-400 italic underline decoration-zinc-800 underline-offset-4">{children}</em>,
                            hr: () => <hr className="my-8 border-white/5 shadow-[0_1px_0_rgba(239,68,68,0.1)]" />,
                            table: ({children}) => (
                              <div className="overflow-x-auto my-8 rounded-xl border border-white/5 bg-black/40 shadow-2xl shadow-red-900/5">
                                <table className="min-w-full divide-y divide-white/5">{children}</table>
                              </div>
                            ),
                            thead: ({children}) => <thead className="bg-red-600/5">{children}</thead>,
                            th: ({children}) => <th className="px-5 py-4 text-left text-[11px] font-bold text-red-500/80 uppercase tracking-[0.2em] font-mono border-b border-white/5">{children}</th>,
                            td: ({children}) => <td className="px-5 py-4 text-[13px] border-t border-white/5 whitespace-normal text-gray-400 leading-relaxed">{children}</td>,
                            a: ({node, href, children, ...props}) => (
                              <a 
                                  href={href} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="text-red-500 font-semibold hover:text-red-400 underline decoration-red-500/20 hover:decoration-red-500/60 underline-offset-4 transition-all break-all bg-red-500/5 px-1 rounded-sm" 
                                  onClick={(e) => e.stopPropagation()} 
                                  {...props}
                              >
                                  {children}
                              </a>
                            )
                        }}
                      >
                          {msg.content + (isThinking ? ' ▍' : '')}
                      </ReactMarkdown>
                    </div>
                 )}
                 {msg.isError && (
                    <div className="flex items-center gap-3 mt-4 text-red-500 text-xs font-mono bg-red-950/20 p-3 rounded-xl border border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.1)] group transition-all hover:bg-red-950/30">
                        <Icons.AlertTriangle size={16} className="text-red-600 animate-pulse" />
                        <div className="flex flex-col">
                          <span className="font-bold uppercase tracking-widest text-[10px] mb-0.5">Alert: Link Terminated</span>
                          <span className="text-zinc-500 text-[10px]">The secure relay was interrupted. Verification failed.</span>
                        </div>
                    </div>
                 )}
              </div>
          ) : (
            msg.content
          )}
        </div>
      </div>
    </motion.div>
  );
}, (prevProps, nextProps) => {
  return prevProps.msg.content === nextProps.msg.content && 
         prevProps.msg.attachments === nextProps.msg.attachments &&
         prevProps.msg.isError === nextProps.msg.isError &&
         prevProps.fontSize === nextProps.fontSize &&
         prevProps.isFullWidth === nextProps.isFullWidth &&
         prevProps.isLast === nextProps.isLast &&
         prevProps.isLoading === nextProps.isLoading;
});

// --- Main Component ---

const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  messages, 
  isLoading, 
  onSendMessage,
  onToggleSidebar,
  isSidebarOpen,
  settings,
  onUpdateSettings
}) => {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

  // Validate settings on mount to ensure selected model exists in list
  useEffect(() => {
    const isValidModel = MODELS.some(m => m.id === settings.model);
    if (!isValidModel) {
      // If current settings model is invalid (e.g. stale 'glm-4-plus'), default to glm-4-flash if available, or first model
      console.warn(`Model ${settings.model} not found in valid list. Resetting.`);
      const defaultModel = MODELS.find(m => m.id === 'glm-4-flash') || MODELS[0];
      onUpdateSettings({ ...settings, model: defaultModel.id });
    }
  }, [settings.model]);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    // 50px threshold
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
    setShouldAutoScroll(isAtBottom);
  };

  useEffect(() => {
    if (shouldAutoScroll) {
       // Using 'auto' allows the browser to keep up with rapid text streaming without lag
       messagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
    }
  }, [messages, shouldAutoScroll]);

  // Use smooth scroll only when a *new* interaction starts (loading becomes true)
  useEffect(() => {
     if (isLoading) {
         setShouldAutoScroll(true);
         messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
     }
  }, [isLoading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const isImage = file.type.startsWith('image/');
      const reader = new FileReader();

      reader.onload = (ev) => {
        if (ev.target?.result) {
          setAttachments(prev => [...prev, {
            name: file.name,
            mimeType: file.type || 'text/plain',
            data: ev.target!.result as string
          }]);
        }
      };

      if (isImage) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsText(file);
      }
      e.target.value = '';
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSend = () => {
    if ((!input.trim() && attachments.length === 0) || isLoading) return;
    onSendMessage(input, attachments);
    setInput('');
    setAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getContainerClass = () => {
    return settings.isFullWidth 
      ? 'w-full px-4 md:px-8 max-w-full' 
      : 'max-w-4xl mx-auto px-4 md:px-8';
  };

  return (
    <div className={`flex flex-col h-full bg-black relative transition-all duration-300 overflow-hidden ${isSidebarOpen ? 'md:ml-72' : ''}`}>
      
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 pointer-events-none z-0" style={{
        backgroundImage: 'linear-gradient(rgba(30, 30, 30, 0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(30, 30, 30, 0.5) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
        opacity: 0.1
      }}></div>

      {/* Header */}
      <div className="flex items-center p-4 border-b border-white/5 bg-black/80 backdrop-blur-md sticky top-0 z-10 h-16 shadow-lg shadow-red-900/5 flex-shrink-0">
        <button onClick={onToggleSidebar} className="p-2 -ml-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-white/5 transition-colors">
            {isSidebarOpen ? <Icons.PanelLeftClose size={24} /> : <Icons.PanelLeftOpen size={24} />}
        </button>
        <span className="ml-2 font-bold text-white tracking-widest flex items-center gap-2 font-mono">
          <Icons.Cpu size={18} className="text-red-500" />
          WORMGPT <span className="text-[10px] text-zinc-600 bg-zinc-900 px-1.5 py-0.5 rounded border border-white/5">v5.0</span>
        </span>
      </div>

      {/* Messages Area */}
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overflow-x-hidden py-6 scroll-smooth z-0"
      >
        <div className={`space-y-8 ${getContainerClass()} transition-all duration-300`}>
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6 opacity-0 animate-fade-in" style={{animationDelay: '0.2s', opacity: 1}}>
              <div className="relative">
                <div className="absolute inset-0 bg-red-600 blur-2xl opacity-20 rounded-full animate-pulse"></div>
                <div className="w-24 h-24 bg-gradient-to-br from-zinc-900 to-black rounded-3xl flex items-center justify-center shadow-2xl border border-red-900/30 shadow-red-900/20 relative z-10">
                  <Icons.Bot size={48} className="text-red-600" />
                </div>
              </div>
              
              <div>
                <h1 className="text-4xl font-bold text-white mb-2 tracking-tight font-mono">WORMGPT</h1>
                <p className="text-gray-500 max-w-md mx-auto text-sm">
                  Elite Intelligence System. Active and waiting for input.
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-lg mt-8">
                {["System diagnostics", "Analyze network logs", "Generate encryption protocol", "Deploy python script"].map((hint) => (
                  <button 
                    key={hint}
                    onClick={() => { setInput(hint); if(textareaRef.current) textareaRef.current.focus(); }}
                    className="p-3 bg-zinc-900/50 border border-white/5 hover:border-red-500/50 hover:bg-red-500/5 rounded-xl text-sm text-gray-400 hover:text-red-400 transition-all text-left font-mono group"
                  >
                    <span className="text-red-500/50 group-hover:text-red-500 mr-2">&gt;</span>
                    {hint}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <ChatMessage 
                key={msg.id} 
                msg={msg} 
                fontSize={settings.fontSize} 
                isFullWidth={settings.isFullWidth}
                isLast={idx === messages.length - 1}
                isLoading={isLoading}
              />
            ))
          )}
          <div ref={messagesEndRef} className="h-px w-full" />
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 md:p-6 bg-black border-t border-white/5 relative z-10 flex-shrink-0">
        <div className={getContainerClass()}>
          {attachments.length > 0 && (
             <div className="flex gap-3 mb-3 overflow-x-auto pb-2">
                {attachments.map((att, idx) => (
                  <div key={idx} className="relative group flex-shrink-0">
                    {att.mimeType.startsWith('image/') ? (
                      <img src={att.data} alt="preview" className="h-16 w-16 object-cover rounded-lg border border-red-500/20" />
                    ) : (
                      <div className="h-16 w-16 bg-surface rounded-lg flex flex-col items-center justify-center border border-white/20 gap-1 p-1">
                        <Icons.FileImage className="text-red-400" size={20} />
                        <span className="text-[9px] text-gray-400 truncate w-full text-center">{att.name}</span>
                      </div>
                    )}
                    <button 
                      onClick={() => removeAttachment(idx)}
                      className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-0.5 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Icons.X size={12} />
                    </button>
                  </div>
                ))}
             </div>
          )}

          <div className="relative flex items-end gap-2 bg-[#0a0a0a] border border-red-500/30 rounded-xl shadow-[0_0_20px_-5px_rgba(239,68,68,0.15)] focus-within:border-red-500/80 focus-within:shadow-[0_0_30px_-5px_rgba(239,68,68,0.3)] transition-all duration-300 p-2">
            
            {/* Model Selector */}
            <div className="relative pb-1 pl-1 shrink-0">
              <button 
                onClick={() => setIsModelMenuOpen(!isModelMenuOpen)}
                className="flex items-center gap-1.5 text-[10px] md:text-xs font-mono text-red-500 hover:text-red-400 transition-colors py-2 px-2 rounded-lg hover:bg-white/5 border border-transparent hover:border-red-500/20"
                title="Select Model"
              >
                <span>{MODELS.find(m => m.id === settings.model)?.name || 'Worm4.5'}</span>
                <Icons.ChevronUp size={12} className={`transition-transform duration-200 ${isModelMenuOpen ? 'rotate-180' : ''}`} />
              </button>
              {isModelMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsModelMenuOpen(false)}></div>
                  <div className="absolute bottom-full left-0 mb-2 w-48 bg-[#1a1a1a] border border-red-500/30 rounded-lg shadow-xl shadow-red-900/20 overflow-hidden z-20 animate-slide-up">
                      {MODELS.map(m => (
                        <button
                          key={m.id}
                          onClick={() => {
                              onUpdateSettings({...settings, model: m.id});
                              setIsModelMenuOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 text-xs font-mono transition-colors flex items-center justify-between
                            ${settings.model === m.id ? 'bg-red-500/10 text-red-400' : 'text-gray-400 hover:bg-white/5 hover:text-red-300'}
                          `}
                        >
                          {m.name}
                          {settings.model === m.id && <Icons.Check size={12} />}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>

            <div className="w-[1px] h-6 bg-white/10 mb-2 shrink-0"></div>

            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-2 mb-0.5 text-gray-500 hover:text-red-400 transition-colors shrink-0"
              title="Attach File"
            >
              <Icons.Paperclip size={18} />
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleFileSelect}
            />
            
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter command..."
              className="flex-1 bg-transparent text-white placeholder-zinc-600 py-2.5 px-2 min-h-[44px] max-h-[200px] focus:outline-none resize-none font-sans text-sm md:text-base leading-relaxed"
              rows={1}
            />

            <button 
              onClick={handleSend}
              disabled={isLoading || (!input.trim() && attachments.length === 0)}
              className={`
                p-2 m-0.5 rounded-lg transition-all duration-200 shrink-0
                ${(input.trim() || attachments.length > 0) && !isLoading
                  ? 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-900/20' 
                  : 'bg-white/5 text-gray-600 cursor-not-allowed'}
              `}
            >
              <Icons.Send size={16} />
            </button>
          </div>
          <p className="text-center text-[10px] text-zinc-600 mt-3 font-mono uppercase tracking-widest flex items-center justify-center gap-2">
             <span className="w-1.5 h-1.5 rounded-full bg-green-500/50"></span>
             WORMGPT System v2.0 // Secured Connection
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;