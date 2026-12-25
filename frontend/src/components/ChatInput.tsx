/**
 * ChatInput Component
 * 
 * Input bar with send button, mic placeholder, and attachment placeholder.
 */

import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Paperclip, Loader2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
  disabled?: boolean;
  voiceLang?: string;
}

export default function ChatInput({ onSend, isLoading, disabled, voiceLang }: ChatInputProps) {
  const { language, t } = useLanguage();
  const [message, setMessage] = useState('');
  const [listening, setListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      try { recognitionRef.current?.stop(); } catch {}
    };
  }, []);

  const toggleVoiceInput = () => {
    if (listening) {
      try { recognitionRef.current?.stop(); } catch {}
      setListening(false);
      return;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert(language === 'te'
        ? 'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ అందుబాటులో లేదు. దయచేసి Chrome ఉపయోగించండి.'
        : 'Voice input is not supported in this browser. Please use Chrome or Edge.');
      return;
    }
    const rec = new SpeechRec();
    const effective = voiceLang && voiceLang !== 'auto' ? voiceLang : language;
    rec.lang = effective === 'te' ? 'te-IN' : effective === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setMessage(prev => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognitionRef.current = rec;
    try { rec.start(); } catch { setListening(false); }
  };

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 120) + 'px';
    }
  }, [message]);

  const handleSend = () => {
    if (message.trim() && !isLoading && !disabled) {
      onSend(message);
      setMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-[#9ecfb0] bg-[#d4f1e0]/88 backdrop-blur-xl p-4">
      <div className="flex items-end gap-2 max-w-4xl mx-auto">
        {/* Attachment button (Phase 6) */}
        <button
          className="flex-shrink-0 p-2.5 rounded-xl text-[#2d5a3b] hover:text-[#14331e] hover:bg-[#bfe8ce] transition-all"
          title="Attach image (coming in Phase 6)"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        {/* Input */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.chat.inputPlaceholder}
            disabled={isLoading || disabled}
            rows={1}
            className="w-full px-4 py-3 rounded-2xl border border-[#8ec6a3] bg-[#effcf4] text-[#122e1b] placeholder-[#477355] resize-none focus:outline-none focus:ring-2 focus:ring-[#276d3f]/40 focus:border-[#276d3f] transition-all text-sm font-medium"
          />
        </div>

        {/* Mic button — Web Speech API (en-IN / te-IN) */}
        <button
          onClick={toggleVoiceInput}
          disabled={isLoading || disabled}
          className={`flex-shrink-0 p-2.5 rounded-xl transition-all ${
            listening
              ? 'bg-red-600 text-white animate-pulse shadow-md'
              : 'text-[#2d5a3b] hover:text-[#14331e] hover:bg-[#bfe8ce]'
          }`}
          title={language === 'te' ? 'వాయిస్ ద్వారా అడగండి (తెలుగు)' : 'Speak your question (English)'}
          aria-label="Voice input"
        >
          {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={!message.trim() || isLoading || disabled}
          className="flex-shrink-0 p-2.5 rounded-xl bg-gradient-to-br from-[#1f6036] to-[#174828] text-white shadow-md shadow-[#174828]/25 hover:from-[#1a522d] hover:to-[#123b20] disabled:opacity-45 disabled:shadow-none transition-all hover:scale-105 active:scale-95"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </div>

      <p className="text-center text-[11px] font-medium text-[#2f5b3d] mt-2">
        {t.chat.disclaimer}
      </p>
    </div>
  );
}
