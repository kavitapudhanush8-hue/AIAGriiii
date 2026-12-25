/**
 * AgriBot TypeScript type definitions
 */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: string[];
  intent?: string;
}

export interface ChatRequest {
  message: string;
  conversation_id?: string;
  language?: string;
}

export interface ChatResponse {
  response: string;
  conversation_id: string;
  sources?: string[];
  intent?: string;
  language: string;
  timestamp: string;
}

export interface HealthResponse {
  status: string;
  version: string;
  service: string;
}

export interface CropRecommendationRequest {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
}

export interface CropRecommendationResponse {
  crop: string;
  confidence: number;
  details?: string;
}

export interface DiseaseDetectionResponse {
  disease: string;
  confidence: number;
  symptoms?: string[];
  prevention?: string[];
}

export interface WeatherData {
  temperature: number;
  humidity: number;
  rain_probability: number;
  wind_speed: number;
  condition: string;
  forecast?: string;
}

export interface MarketPrice {
  crop: string;
  market: string;
  price: number;
  unit: string;
  date: string;
}

export interface NavItem {
  name: string;
  path: string;
  icon: string;
  badge?: string;
  disabled?: boolean;
}

export interface QuickAction {
  title: string;
  description: string;
  icon: string;
  path: string;
  color: string;
}
