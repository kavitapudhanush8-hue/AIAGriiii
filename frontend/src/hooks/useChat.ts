/**
 * useChat hook — Manages chat state, interactions, and persistent question history
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import type { ChatMessage } from '../types';
import { sendChatMessage } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

export interface QuestionHistoryItem {
  id: string;
  question: string;
  timestamp: string;
  messageId?: string;
}

export type ChatReplyLanguage = 'auto' | 'en' | 'hi' | 'te' | 'tenglish';

const HISTORY_STORAGE_KEY = 'agribot_question_history_v1';
const CHAT_LANG_STORAGE_KEY = 'agribot_chat_language_v1';

function loadSavedChatLanguage(): ChatReplyLanguage {
  try {
    const raw = localStorage.getItem(CHAT_LANG_STORAGE_KEY);
    if (raw === 'auto' || raw === 'en' || raw === 'hi' || raw === 'te' || raw === 'tenglish') return raw;
  } catch {
    // ignore
  }
  return 'auto';
}

function loadSavedHistory(): QuestionHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useChat() {
  const { language: appLanguage } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [questionHistory, setQuestionHistory] = useState<QuestionHistoryItem[]>(loadSavedHistory);
  const [chatLanguage, setChatLanguageState] = useState<ChatReplyLanguage>(loadSavedChatLanguage);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const messageIdCounter = useRef(0);

  const setChatLanguage = useCallback((lang: ChatReplyLanguage) => {
    setChatLanguageState(lang);
    try {
      localStorage.setItem(CHAT_LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(questionHistory.slice(0, 50)));
    } catch {
      // ignore storage quota errors
    }
  }, [questionHistory]);

  const generateId = () => {
    messageIdCounter.current += 1;
    return `msg-${Date.now()}-${messageIdCounter.current}`;
  };

  const sendMessage = useCallback(async (content: string, language?: string) => {
    const trimmed = content.trim();
    if (!trimmed || isLoading) return;
    const effectiveLang = language || chatLanguage || appLanguage;

    setError(null);

    const userMsgId = generateId();
    const nowIso = new Date().toISOString();

    // Add user message
    const userMessage: ChatMessage = {
      id: userMsgId,
      role: 'user',
      content: trimmed,
      timestamp: nowIso,
    };
    setMessages(prev => [...prev, userMessage]);

    // Save question into side history (newest first, deduping identical consecutive question)
    setQuestionHistory(prev => {
      const nextItem: QuestionHistoryItem = {
        id: `q-${Date.now()}-${messageIdCounter.current}`,
        question: trimmed,
        timestamp: nowIso,
        messageId: userMsgId,
      };
      const filtered = prev.filter(item => item.question.toLowerCase() !== trimmed.toLowerCase());
      return [nextItem, ...filtered].slice(0, 50);
    });

    setIsLoading(true);

    try {
      const response = await sendChatMessage({
        message: trimmed,
        conversation_id: conversationId,
        language: effectiveLang,
      });

      setConversationId(response.conversation_id);

      // Add assistant message
      const assistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: response.response,
        timestamp: response.timestamp,
        sources: response.sources,
        intent: response.intent,
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to send message';
      setError(errorMsg);
      
      // Add error message
      const errorMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: '⚠️ I\'m having trouble connecting to the server. Please check that the backend is running and try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, conversationId, chatLanguage, appLanguage]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setConversationId(undefined);
    setError(null);
  }, []);

  const clearHistory = useCallback(() => {
    setQuestionHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const removeHistoryItem = useCallback((id: string) => {
    setQuestionHistory(prev => prev.filter(item => item.id !== id));
  }, []);

  const retryLast = useCallback(() => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      // Remove last assistant message (error)
      setMessages(prev => {
        const newMsgs = [...prev];
        if (newMsgs.length > 0 && newMsgs[newMsgs.length - 1].role === 'assistant') {
          newMsgs.pop();
        }
        // Also remove the user message so sendMessage re-adds it
        if (newMsgs.length > 0 && newMsgs[newMsgs.length - 1].role === 'user') {
          newMsgs.pop();
        }
        return newMsgs;
      });
      sendMessage(lastUserMsg.content);
    }
  }, [messages, sendMessage]);

  return {
    messages,
    questionHistory,
    chatLanguage,
    setChatLanguage,
    isLoading,
    error,
    conversationId,
    sendMessage,
    clearChat,
    clearHistory,
    removeHistoryItem,
    retryLast,
  };
}
