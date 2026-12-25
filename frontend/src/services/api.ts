/**
 * AgriBot API Service
 * 
 * Centralized API communication layer using Axios.
 * All backend calls go through this service.
 */

import axios from 'axios';
import type { ChatRequest, ChatResponse, HealthResponse } from '../types';

// API base URL — uses Vite proxy in development
const API_BASE = import.meta.env.VITE_API_BASE || '';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error(`API Error [${error.response.status}]:`, error.response.data);
    } else if (error.request) {
      console.error('API Error: No response received', error.request);
    } else {
      console.error('API Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// ==========================================
// System
// ==========================================

export async function checkHealth(): Promise<HealthResponse> {
  const response = await api.get<HealthResponse>('/health');
  return response.data;
}

// ==========================================
// Chat
// ==========================================

export async function sendChatMessage(request: ChatRequest): Promise<ChatResponse> {
  const response = await api.post<ChatResponse>('/api/chat', request);
  return response.data;
}

export async function getChatHistory(): Promise<{ conversations: Array<{
  conversation_id: string;
  message_count: number;
  last_message: string;
  updated_at: string;
}> }> {
  const response = await api.get('/api/chat/history');
  return response.data;
}

// ==========================================
// Crops (Phase 5)
// ==========================================

export async function getCropInfo(cropName: string) {
  const response = await api.get(`/api/crops/${cropName}`);
  return response.data;
}

export async function recommendCrop(data: {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
}) {
  const response = await api.post('/api/crops/recommend', data);
  return response.data;
}

// ==========================================
// Disease (Phase 6)
// ==========================================

export async function predictDisease(imageFile: File) {
  const formData = new FormData();
  formData.append('file', imageFile);
  const response = await api.post('/api/disease/predict', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

// ==========================================
// Weather (Phase 7)
// ==========================================

export async function getWeather(params?: { city?: string; lat?: number; lon?: number }) {
  const response = await api.get('/api/weather', { params });
  return response.data;
}

// ==========================================
// Market (Phase 7)
// ==========================================

export async function getMarketPrices(params?: { crop?: string; market?: string }) {
  const response = await api.get('/api/market', { params });
  return response.data;
}

export default api;
