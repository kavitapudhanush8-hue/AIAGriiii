/**
 * Chat Page
 * 
 * Full chat interface with high-contrast light green crystal theme
 * and a persistent side panel showing question history.
 */

import { useEffect, useRef, useState } from 'react';
import { Wheat, Trash2, RotateCcw, Sparkles, History, X, MessageSquare, PanelRightOpen, PanelRightClose, Globe } from 'lucide-react';
import ChatMessage from '../components/ChatMessage';
import ChatInput from '../components/ChatInput';
import { useChat } from '../hooks/useChat';
import type { QuestionHistoryItem, ChatReplyLanguage } from '../hooks/useChat';
import { useLanguage } from '../context/LanguageContext';

const CHAT_LANG_OPTIONS: { value: ChatReplyLanguage; label: string }[] = [
  { value: 'auto', label: '🌐 Auto Detect' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'te', label: 'తెలుగు (Telugu)' },
  { value: 'tenglish', label: 'Tenglish' },
];

export default function Chat() {
  const { t } = useLanguage();
  const c = t.chat;
  const {
    messages,
    questionHistory,
    chatLanguage,
    setChatLanguage,
    isLoading,
    error,
    sendMessage,
    clearChat,
    clearHistory,
    removeHistoryItem,
    retryLast,
  } = useChat();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showHistory, setShowHistory] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleHistoryClick = (item: QuestionHistoryItem) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setShowHistory(false);
    }
    const existsInCurrentChat = item.messageId && messages.some(m => m.id === item.messageId);
    if (existsInCurrentChat && item.messageId) {
      const el = document.getElementById(item.messageId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMsgId(item.messageId);
        setTimeout(() => setHighlightedMsgId(null), 1800);
        return;
      }
    }
    // If not in the current conversation (e.g. previous session), re-ask it directly
    sendMessage(item.question);
  };

  return (
    <div className="flex h-full min-h-0">
      {/* Main Chat Column */}
      <div className="flex min-w-0 flex-1 flex-col h-full">
        {/* Chat header */}
        <div className="px-4 lg:px-6 py-3 border-b border-[#9ecfb0] bg-[#d4f1e0]/82 backdrop-blur-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#276d3f] to-[#1a502d] flex items-center justify-center shadow-md shadow-[#1a502d]/20">
              <Wheat className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#14331e]">{c.title}</h3>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-[#1e7a3d] animate-pulse" />
                <span className="text-xs font-medium text-[#2f5d3e]">
                  {isLoading ? c.thinking : c.online}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Reply language selector (Auto / English / Hindi / Telugu / Tenglish) */}
            <div className="flex items-center gap-1.5">
              <span className="hidden lg:inline text-[10px] font-bold uppercase tracking-wider text-[#2f5d3e]">
                LANGUAGE
              </span>
              <div className="relative flex items-center">
                <Globe className="pointer-events-none absolute left-2 w-3.5 h-3.5 text-[#1d5932]" />
                <select
                  value={chatLanguage}
                  onChange={(e) => setChatLanguage(e.target.value as ChatReplyLanguage)}
                  aria-label="Reply language"
                  className="appearance-none rounded-lg border border-[#72b58b] bg-[#ecfcf2] pl-7 pr-6 py-1.5 text-xs font-semibold text-[#13331e] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#1f6b3a]/40 cursor-pointer"
                >
                  {CHAT_LANG_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-[#f3fdf6] text-[#13331e]"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-2 text-[10px] text-[#1d5932]">▾</span>
              </div>
            </div>

            {error && (
              <button
                onClick={retryLast}
                className="p-2 rounded-lg hover:bg-[#bfe8ce] text-[#9b5b13] transition-colors"
                title={c.retry}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={clearChat}
              className="p-2 rounded-lg hover:bg-[#bfe8ce] text-[#355e41] hover:text-[#9c2b23] transition-colors"
              title={c.clearChat}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowHistory(v => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                showHistory
                  ? 'bg-[#1d5932] text-[#f2fff6] border-[#144023]'
                  : 'bg-[#e6f9ed] text-[#1d4c2c] border-[#96cca9] hover:bg-[#cdeed9]'
              }`}
              title={showHistory ? c.historyTitle : c.historyTitle}
              aria-label={c.historyTitle}
              aria-expanded={showHistory}
            >
              {showHistory ? (
                <PanelRightClose className="w-4 h-4 shrink-0" />
              ) : (
                <PanelRightOpen className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden sm:inline">{c.history}</span>
              {questionHistory.length > 0 && (
                <span className={`px-1.5 rounded-full text-[10px] ${showHistory ? 'bg-[#f2fff6]/20 text-white' : 'bg-[#1d5932]/15 text-[#174627]'}`}>
                  {questionHistory.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 lg:px-6 py-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {messages.length === 0 ? (
              /* Empty state */
              <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#276d3f] to-[#1a502d] flex items-center justify-center shadow-xl shadow-[#1a502d]/25 mb-6">
                  <Wheat className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-[#14331e] mb-2">
                  {c.welcomeTitle}
                </h2>
                <p className="text-[#2f5a3c] font-medium text-center max-w-md mb-8">
                  {c.welcomeDesc}
                </p>

                {/* Suggested questions */}
                <div className="w-full max-w-lg">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-[#1f6b3a]" />
                    <span className="text-sm font-semibold text-[#1d4629]">
                      {c.tryAsking}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {c.suggested.map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => sendMessage(q.replace(/^[^\s]+ /, ''))}
                        className="crystal-card px-4 py-3 rounded-xl border text-left text-sm font-medium text-[#163821] hover:border-[#2a7342] transition-all"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Messages */
              <>
                {messages.map((msg) => (
                  <ChatMessage
                    key={msg.id}
                    message={msg}
                    highlighted={msg.id === highlightedMsgId}
                  />
                ))}

                {/* Typing indicator */}
                {isLoading && (
                  <div className="flex gap-3 animate-fade-in">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#276d3f] to-[#1a502d] flex items-center justify-center shadow-md">
                      <Wheat className="w-4.5 h-4.5 text-white" />
                    </div>
                    <div className="crystal-card px-4 py-3 rounded-2xl rounded-bl-md border">
                      <div className="flex gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-[#1f6b3a] animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 rounded-full bg-[#1f6b3a] animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 rounded-full bg-[#1f6b3a] animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input */}
        <ChatInput onSend={sendMessage} isLoading={isLoading} voiceLang={chatLanguage} />
      </div>

      {/* Mobile backdrop for slide-out Question History drawer */}
      {showHistory && (
        <div
          className="fixed inset-0 z-40 bg-[#152719]/45 backdrop-blur-sm md:hidden"
          onClick={() => setShowHistory(false)}
          aria-hidden="true"
        />
      )}

      {/* Right Question History Panel — slide-out drawer on mobile, docked sidebar on desktop */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-[min(310px,86vw)] shrink-0 flex-col border-l border-[#9ecfb0] bg-[#d6f2e1]/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out md:static md:z-auto md:w-[290px] md:bg-[#d6f2e1]/82 md:shadow-none ${
          showHistory
            ? 'translate-x-0 md:flex'
            : 'translate-x-full pointer-events-none md:hidden'
        }`}
        aria-label={c.historyTitle}
      >
          <div className="flex items-center justify-between border-b border-[#9ecfb0] px-4 py-3.5">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#1d5932]" />
              <h4 className="text-sm font-bold text-[#14331e]">{c.historyTitle}</h4>
            </div>
            <div className="flex items-center gap-1">
              {questionHistory.length > 0 && (
                <button
                  onClick={clearHistory}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold text-[#8c2d25] hover:bg-[#e8cfc9]/60 transition-colors"
                  title={c.clearHistory}
                >
                  {c.clearHistory}
                </button>
              )}
              <button
                onClick={() => setShowHistory(false)}
                className="rounded-md p-1 text-[#2f5b3d] hover:bg-[#bfe8ce] transition-colors"
                aria-label="Hide question history"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {questionHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-12 px-4">
                <div className="w-10 h-10 rounded-xl bg-[#bfe8ce] flex items-center justify-center mb-3">
                  <MessageSquare className="w-5 h-5 text-[#1d5932]" />
                </div>
                <p className="text-xs font-semibold text-[#1a4327]">{c.noHistory}</p>
                <p className="mt-1 text-[11px] leading-4 text-[#355e41]">
                  {c.noHistoryDesc}
                </p>
              </div>
            ) : (
              questionHistory.map((item) => {
                const inCurrentChat = Boolean(item.messageId && messages.some(m => m.id === item.messageId));
                return (
                  <div
                    key={item.id}
                    className="group crystal-card relative rounded-xl border p-3 transition-all cursor-pointer"
                    onClick={() => handleHistoryClick(item)}
                  >
                    <p className="pr-5 text-xs font-semibold leading-snug text-[#13331e] line-clamp-2">
                      {item.question}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-[#2f5b3d]">
                      <span>
                        {new Date(item.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="rounded-full bg-[#c1e9cf] px-1.5 py-0.5 text-[10px] font-semibold text-[#164426]">
                        {inCurrentChat ? c.jump : c.askAgain}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeHistoryItem(item.id);
                      }}
                      className="absolute right-2 top-2 rounded p-0.5 text-[#355e41] opacity-100 md:opacity-0 md:group-hover:opacity-100 hover:bg-[#e8cfc9]/80 hover:text-[#8c2d25] transition-all"
                      aria-label={c.remove}
                      title={c.remove}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
      </aside>
    </div>
  );
}
