/**
 * ChatMessage Component
 * 
 * Renders individual chat messages with different styles for user and assistant.
 * Supports markdown-like formatting and source references.
 */

import { useState } from 'react';
import { User, Wheat, Volume2, VolumeX } from 'lucide-react';
import type { ChatMessage as ChatMessageType } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface ChatMessageProps {
  message: ChatMessageType;
  highlighted?: boolean;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatContent(content: string): string {
  let html = escapeHtml(content);
  // Convert markdown bold to high-contrast strong text
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-[#0e2c18]">$1</strong>');
  // Convert markdown bullet points
  html = html.replace(/^(?:•|-|\*) /gm, '<span class="text-[#1f6b3a] font-bold mr-1.5">•</span>');
  // Convert newlines to <br>
  html = html.replace(/\n/g, '<br/>');
  return html;
}

export default function ChatMessage({ message, highlighted = false }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const { language } = useLanguage();
  const [speaking, setSpeaking] = useState(false);

  const toggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = message.content.replace(/[*_`#•]/g, ' ');
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = /[\u0c00-\u0c7f]/.test(cleanText)
      ? 'te-IN'
      : /[\u0900-\u097f]/.test(cleanText)
      ? 'hi-IN'
      : language === 'te'
      ? 'te-IN'
      : 'en-IN';
    utter.rate = 0.96;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div
      id={message.id}
      className={`flex gap-3 scroll-mt-6 transition-all ${isUser ? 'flex-row-reverse' : ''} animate-fade-in`}
    >
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center shadow-md ${
          isUser
            ? 'bg-gradient-to-br from-[#1f6036] to-[#174828] shadow-[#174828]/25'
            : 'bg-gradient-to-br from-[#2d7a46] to-[#1e5a33] shadow-[#1e5a33]/25'
        }`}
      >
        {isUser ? (
          <User className="w-4.5 h-4.5 text-white" />
        ) : (
          <Wheat className="w-4.5 h-4.5 text-white" />
        )}
      </div>

      {/* Message bubble */}
      <div
        className={`max-w-[82%] lg:max-w-[74%] ${
          isUser ? 'items-end' : 'items-start'
        }`}
      >
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed transition-all ${
            isUser
              ? `bg-gradient-to-br from-[#1f6036] to-[#174828] text-[#f5fff8] rounded-br-md shadow-md shadow-[#174828]/20 ${highlighted ? 'ring-2 ring-[#10381e] ring-offset-2 ring-offset-[#dcf4e6]' : ''}`
              : 'crystal-card text-[#14301d] rounded-bl-md border'
          }`}
        >
          <div
            dangerouslySetInnerHTML={{ __html: formatContent(message.content) }}
          />
        </div>

        {/* High-contrast source badges */}
        {message.sources && message.sources.length > 0 && !isUser && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.sources.map((source, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1d5932] text-[#f2fff6] border border-[#144023] shadow-sm"
              >
                <span>📚</span>
                <span>{source}</span>
              </span>
            ))}
          </div>
        )}

        {/* High-contrast timestamp + read-aloud button */}
        <div className={`mt-1 flex items-center gap-2 ${isUser ? 'justify-end' : ''}`}>
          <p className="text-[11px] font-medium text-[#2f5b3d]">
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
          {!isUser && (
            <button
              onClick={toggleSpeak}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#1d5932] hover:bg-[#c2ebd1] transition-colors"
              title={speaking ? 'Stop reading' : 'Read aloud'}
            >
              {speaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
              <span>{speaking ? (language === 'te' ? 'ఆపండి' : 'Stop') : (language === 'te' ? 'వినండి' : 'Listen')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
