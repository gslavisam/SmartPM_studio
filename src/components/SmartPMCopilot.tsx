import { useState, useRef, useEffect } from 'react';
import { Bot, Sparkles, X, Send, Trash2, Copy, Check, ChevronDown, HelpCircle, BookOpen, Layers, ArrowRightLeft, ShieldCheck, RefreshCw, MessageSquareText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isFallback?: boolean;
  model?: string;
}

interface SmartPMCopilotProps {
  currentProjectName?: string;
  currentBoardName?: string;
  columnsCount?: number;
  cardsCount?: number;
  membersCount?: number;
  columnNames?: string[];
  externalOpenState?: boolean;
  onCloseExternal?: () => void;
}

export default function SmartPMCopilot({
  currentProjectName,
  currentBoardName,
  columnsCount,
  cardsCount,
  membersCount,
  columnNames,
  externalOpenState,
  onCloseExternal,
}: SmartPMCopilotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ available: boolean; model: string; mode: string }>({
    available: false,
    model: 'gemini-3.7-flash',
    mode: 'checking'
  });
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I am your **SmartPM Copilot** 🤖 powered by **Gemini 3.7 Flash** — your virtual assistant for app guidance and expert advisor on **Project Management methodologies**.\n\nYou can ask me about:\n- 🚀 **App Features** (how to transfer cards across boards, configure RACI multiselect, AI bulk import, execution percentages...)\n- 📚 **PM Methodologies & Agile Practices** (Scrum, Kanban, PRINCE2, WBS, EVM, OKRs, prioritization frameworks...)\n- 📊 **Analyzing your current project and board data**`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [includeContext, setIncludeContext] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check AI health and mode
  useEffect(() => {
    fetch('/api/ai/status')
      .then(res => res.json())
      .then(data => {
        if (data) {
          setAiStatus(data);
        }
      })
      .catch(() => {
        setAiStatus({ available: false, model: 'gemini-3.7-flash', mode: 'fallback_engine' });
      });
  }, [isOpen]);

  // Sync external trigger state if provided
  useEffect(() => {
    if (externalOpenState !== undefined) {
      setIsOpen(externalOpenState);
    }
  }, [externalOpenState]);

  const handleClose = () => {
    setIsOpen(false);
    if (onCloseExternal) {
      onCloseExternal();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputQuery).trim();
    if (!query || isLoading) return;

    const userMessage: CopilotMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputQuery('');
    setIsLoading(true);

    try {
      // Build context payload if enabled
      const contextPayload = includeContext ? {
        projectName: currentProjectName || 'Default Project',
        boardName: currentBoardName || 'Sprint Board',
        columnsCount: columnsCount || 0,
        cardsCount: cardsCount || 0,
        membersCount: membersCount || 0,
        columnNames: columnNames || []
      } : undefined;

      const payloadMessages = updatedMessages
        .filter(m => m.id !== 'welcome')
        .map(m => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: payloadMessages.length > 0 ? payloadMessages : [{ role: 'user', content: query }],
          context: contextPayload
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Server did not respond.');
      }

      const data = await res.json();
      const assistantMessage: CopilotMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: data.responseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isFallback: data.isFallback,
        model: data.model
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      const errorMessage: CopilotMessage = {
        id: `err_${Date.now()}`,
        role: 'assistant',
        content: `⚠️ Sorry, an error occurred: **${err.message || 'Unknown error'}**.\nPlease check network connection or Gemini API key configuration.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isFallback: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome_reset',
        role: 'assistant',
        content: 'Conversation reset. How can I help you with your project or SmartPM app?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const SUGGESTED_CHIPS = [
    { label: '📐 What is SpecDev Center?', query: 'Explain the three-part structure of SpecDev module (Specifications, Gherkin acceptance tests, versioning, and AI card generation).' },
    { label: '🔄 How to move a card to another board?', query: 'How does card transfer to another board within the same project work?' },
    { label: '👥 RACI Matrix & Multiselect', query: 'Explain R, A, C, and I roles and how to select multiple consulted team members.' },
    { label: '📈 Execution Percentage', query: 'How is completion percentage calculated for the full board and project phases?' },
    { label: '🎯 Scrum vs. Kanban', query: 'What are the key differences between Scrum and Kanban and when to use each?' },
    { label: '📊 Analyze my current project', query: 'Please analyze my current project and board and provide helpful PM recommendations.' },
    { label: '📋 AI Bulk Text Import', query: 'How to use the Import button to turn raw text into cards using AI?' }
  ];

  // Helper for rendering simple markdown
  const renderFormattedText = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      // Header check
      if (line.startsWith('### ')) {
        return (
          <h4 key={idx} className="font-bold text-slate-900 dark:text-white text-sm mt-2 mb-1">
            {line.replace('### ', '')}
          </h4>
        );
      }
      if (line.startsWith('## ') || line.startsWith('# ')) {
        return (
          <h3 key={idx} className="font-bold text-indigo-900 dark:text-indigo-200 text-base mt-2 mb-1">
            {line.replace(/^#+\s*/, '')}
          </h3>
        );
      }

      // Process inline bolding
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const formattedLine = parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-bold text-indigo-950 dark:text-indigo-200">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return part;
      });

      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        return (
          <li key={idx} className="ml-4 list-disc text-slate-700 dark:text-slate-300 text-xs my-0.5 leading-relaxed">
            {formattedLine}
          </li>
        );
      }

      if (!line.trim()) {
        return <div key={idx} className="h-1.5" />;
      }

      return (
        <p key={idx} className="text-xs text-slate-700 dark:text-slate-300 my-0.5 leading-relaxed">
          {formattedLine}
        </p>
      );
    });
  };

  return (
    <>
      {/* Floating Trigger Button (Bottom Right) */}
      {!isOpen && (
        <motion.button
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-700 text-white p-3.5 sm:px-4 sm:py-3.5 rounded-full shadow-2xl border border-indigo-400/30 flex items-center gap-2.5 cursor-pointer group hover:shadow-indigo-500/25 transition-all"
          title="SmartPM Copilot - AI Guide & PM Advisor"
        >
          <div className="relative">
            <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <Bot size={18} className="text-white group-hover:rotate-12 transition-transform" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-indigo-700 animate-pulse" />
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-xs font-bold leading-none tracking-tight flex items-center gap-1">
              <span>SmartPM Copilot</span>
              <Sparkles size={11} className="text-amber-300 animate-spin" style={{ animationDuration: '4s' }} />
            </div>
            <div className="text-[10px] text-indigo-100 font-medium opacity-90 leading-tight mt-0.5">
              Ask anything (PM & App)
            </div>
          </div>
        </motion.button>
      )}

      {/* Main Copilot Modal Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-[92vw] sm:w-[460px] h-[640px] max-h-[88vh] z-50 flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200/90 dark:border-indigo-900 shadow-2xl overflow-hidden font-sans"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 text-white p-3.5 sm:p-4 border-b border-indigo-800/60 flex items-center justify-between shrink-0 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center gap-3 relative z-10">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-md shadow-indigo-900/50 shrink-0 border border-indigo-400/30">
                  <Bot size={22} className="text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm sm:text-base font-display tracking-tight text-white">SmartPM Copilot</h3>
                    <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 rounded bg-indigo-900/90 text-indigo-200 border border-indigo-700/60 uppercase tracking-wider">
                      Gemini 3.7 Flash
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-indigo-200 font-medium mt-0.5">
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                      {aiStatus.available ? 'Live AI' : 'Resilient Fallback Mode'}
                    </span>
                    <span>•</span>
                    <span className="truncate">PM Guide & Advisor</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 relative z-10">
                <button
                  type="button"
                  onClick={clearChat}
                  title="Clear chat"
                  className="p-1.5 text-indigo-200 hover:text-white hover:bg-indigo-900/60 rounded-lg transition-colors cursor-pointer"
                >
                  <RefreshCw size={15} />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  title="Close Copilot"
                  className="p-1.5 text-indigo-200 hover:text-white hover:bg-rose-900/40 rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Current Active Context Bar */}
            {currentBoardName && (
              <div className="bg-indigo-50/80 dark:bg-slate-800/70 border-b border-indigo-100 dark:border-slate-800 px-3 py-1.5 flex items-center justify-between text-[11px] shrink-0">
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                  <Layers size={13} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="truncate">
                    Context: <strong className="text-slate-900 dark:text-white font-semibold">{currentProjectName || 'Project'}</strong> &rarr; <span className="text-indigo-700 dark:text-indigo-300">{currentBoardName}</span> ({cardsCount || 0} cards)
                  </span>
                </div>
                <label className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 cursor-pointer shrink-0 ml-2">
                  <input
                    type="checkbox"
                    checked={includeContext}
                    onChange={(e) => setIncludeContext(e.target.checked)}
                    className="w-3 h-3 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Send data</span>
                </label>
              </div>
            )}

            {/* Chat Body (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4 bg-slate-50/50 dark:bg-slate-900/50">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl p-3 sm:p-3.5 shadow-xs transition-all relative group ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-br-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/90 dark:border-slate-700 rounded-bl-xs'
                    }`}
                  >
                    {/* Header line for message */}
                    <div className="flex items-center justify-between text-[10px] mb-1 font-semibold opacity-75">
                      <span className="flex items-center gap-1.5">
                        {msg.role === 'user' ? (
                          'You'
                        ) : (
                          <>
                            <Sparkles size={11} className="text-indigo-500 dark:text-indigo-400" />
                            <span>SmartPM Copilot</span>
                            {msg.isFallback !== undefined && (
                              <span className={`text-[9px] px-1 py-0.2 rounded font-mono ${
                                msg.isFallback
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                              }`}>
                                {msg.isFallback ? 'Fallback Engine' : 'Gemini 3.7 Flash'}
                              </span>
                            )}
                          </>
                        )}
                      </span>
                      <span>{msg.timestamp}</span>
                    </div>

                    {/* Message Content */}
                    <div className="space-y-1">
                      {msg.role === 'user' ? (
                        <p className="text-xs sm:text-sm font-medium whitespace-pre-wrap leading-relaxed">
                          {msg.content}
                        </p>
                      ) : (
                        renderFormattedText(msg.content)
                      )}
                    </div>

                    {/* Copy Button for Assistant responses */}
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.content, msg.id)}
                        className="absolute bottom-2 right-2 p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-100 dark:bg-slate-700/80 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Copy response"
                      >
                        {copiedId === msg.id ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Loading indicator */}
              {isLoading && (
                <div className="flex items-center gap-2 p-3 bg-white dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 rounded-2xl max-w-[80%] shadow-xs">
                  <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center shrink-0">
                    <Sparkles size={14} className="text-indigo-600 dark:text-indigo-400 animate-spin" />
                  </div>
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 animate-pulse flex items-center gap-1">
                    <span>SmartPM Copilot is generating response...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Quick Prompt Chips (Horizontal/Grid) */}
            {messages.length <= 2 && !isLoading && (
              <div className="px-3 py-2 bg-slate-100/70 dark:bg-slate-800/40 border-t border-slate-200/60 dark:border-slate-800 shrink-0">
                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <HelpCircle size={11} className="text-indigo-500" />
                  Quick questions & examples:
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {SUGGESTED_CHIPS.map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(chip.query)}
                      className="text-[11px] font-medium bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/80 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 px-2.5 py-1 rounded-lg transition-all text-left shadow-2xs cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Form Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0 flex items-center gap-2"
            >
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Ask a question about the app or PM methodologies..."
                disabled={isLoading}
                className="flex-1 text-xs sm:text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputQuery.trim() || isLoading}
                className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white p-2.5 rounded-xl shadow-md transition-all cursor-pointer shrink-0 disabled:cursor-not-allowed"
                title="Send message"
              >
                <Send size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
