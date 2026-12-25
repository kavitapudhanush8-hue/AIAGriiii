/**
 * Weather Page — Current conditions, 7-day forecast, and farming advisories.
 */

import { useEffect, useState } from 'react';
import {
  CloudSun, Droplets, Wind, Thermometer, Eye, Gauge,
  Search, MapPin, RefreshCw, ChevronRight, AlertTriangle,
  CheckCircle2, Sun, Cloud, CloudRain, Zap
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface WeatherCurrent {
  temperature: number;
  feels_like: number;
  humidity: number;
  rain_probability: number;
  wind_speed: number;
  wind_direction: string;
  condition: string;
  uv_index: number;
  visibility: number;
  pressure: number;
  dew_point: number;
  sunrise: string;
  sunset: string;
  updated_at: string;
}

interface ForecastDay {
  date: string;
  day: string;
  temp_max: number;
  temp_min: number;
  humidity: number;
  rain_probability: number;
  condition: string;
  wind_speed: number;
}

interface WeatherData {
  city: string;
  current: WeatherCurrent;
  forecast: ForecastDay[];
  farming_advisories: string[];
}

const CITIES = [
  'Hyderabad', 'Vijayawada', 'Visakhapatnam', 'Guntur',
  'Warangal', 'Nellore', 'Kurnool', 'Tirupati', 'Rajahmundry', 'Anantapur'
];

function getWeatherIcon(condition: string, size = 'w-8 h-8') {
  const c = condition.toLowerCase();
  if (c.includes('rain')) return <CloudRain className={size} />;
  if (c.includes('thunder') || c.includes('storm')) return <Zap className={size} />;
  if (c.includes('cloud') || c.includes('overcast')) return <Cloud className={size} />;
  return <Sun className={size} />;
}

function getUVLabel(uv: number) {
  if (uv <= 2) return { label: 'Low', color: 'text-green-500' };
  if (uv <= 5) return { label: 'Moderate', color: 'text-yellow-500' };
  if (uv <= 7) return { label: 'High', color: 'text-orange-500' };
  if (uv <= 10) return { label: 'Very High', color: 'text-red-500' };
  return { label: 'Extreme', color: 'text-purple-500' };
}

export default function Weather() {
  const { t } = useLanguage();
  const w = t.weather;
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [city, setCity] = useState('Hyderabad');
  const [searchInput, setSearchInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = async (cityName: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/weather?city=${encodeURIComponent(cityName)}`);
      setWeather(res.data);
    } catch {
      setError('Failed to load weather data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWeather(city); }, [city]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setCity(searchInput.trim());
      setSearchInput('');
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mx-auto mb-4 animate-pulse shadow-xl shadow-blue-500/30">
          <CloudSun className="w-8 h-8 text-white" />
        </div>
        <p className="text-gray-500 dark:text-gray-400">Loading weather data...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex items-center justify-center h-full p-8">
      <div className="text-center max-w-md">
        <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <p className="text-red-500 mb-4">{error}</p>
        <button onClick={() => fetchWeather(city)} className="px-4 py-2 rounded-xl bg-blue-500 text-white hover:bg-blue-600 transition-colors">
          Retry
        </button>
      </div>
    </div>
  );

  if (!weather) return null;
  const { current, forecast, farming_advisories } = weather;
  const uv = getUVLabel(current.uv_index);

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14331e]">{w.title}</h1>
          <p className="text-[#2f5b3d] text-sm">{w.subtitle}</p>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder={w.searchPlaceholder}
              className="pl-9 pr-4 py-2.5 rounded-xl border border-[#b2dec2] bg-[#eafaf0]/80 text-sm text-[#1d3c27] focus:outline-none focus:ring-2 focus:ring-emerald-500 w-48"
            />
          </div>
          <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#1d5932] text-white font-semibold text-sm hover:bg-[#164728] transition-colors">
            {w.searchBtn}
          </button>
          <button type="button" onClick={() => fetchWeather(city)} className="p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* City Chips */}
      <div className="flex flex-wrap gap-2">
        {CITIES.map(c => (
          <button key={c} onClick={() => setCity(c)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              city === c
                ? 'bg-blue-500 text-white border-blue-500 shadow-md shadow-blue-500/25'
                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-blue-300 hover:text-blue-600'
            }`}>
            {c}
          </button>
        ))}
      </div>

      {/* Main Weather Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-700 p-6 lg:p-8 shadow-2xl shadow-blue-500/30">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-80 h-80 bg-white rounded-full -translate-y-1/3 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-white rounded-full translate-y-1/3 -translate-x-1/4" />
        </div>
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-4 h-4 text-blue-200" />
              <span className="text-blue-200 text-sm font-medium">{weather.city}, India</span>
            </div>
            <div className="flex items-start gap-4">
              <div className="text-white opacity-90">
                {getWeatherIcon(current.condition, 'w-16 h-16')}
              </div>
              <div>
                <div className="text-6xl font-bold text-white">{current.temperature}°</div>
                <div className="text-blue-200 text-lg mt-1">{current.condition}</div>
                <div className="text-blue-300 text-sm">Feels like {current.feels_like}°C</div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: <Droplets className="w-4 h-4" />, label: w.humidity, value: `${current.humidity}%` },
              { icon: <Wind className="w-4 h-4" />, label: w.wind, value: `${current.wind_speed} km/h ${current.wind_direction}` },
              { icon: <CloudRain className="w-4 h-4" />, label: w.rainChance, value: `${current.rain_probability}%` },
              { icon: <Eye className="w-4 h-4" />, label: w.visibility, value: `${current.visibility} km` },
            ].map((stat, i) => (
              <div key={i} className="bg-white/15 backdrop-blur-sm rounded-2xl p-3 border border-white/20">
                <div className="flex items-center gap-1.5 text-blue-200 mb-1">{stat.icon}<span className="text-xs">{stat.label}</span></div>
                <div className="text-white font-semibold text-sm">{stat.value}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative mt-4 flex flex-wrap gap-4 text-sm text-blue-200">
          <span>🌅 {w.sunrise}: {current.sunrise}</span>
          <span>🌇 {w.sunset}: {current.sunset}</span>
          <span>💧 {w.dewPoint}: {current.dew_point}°C</span>
          <span>🔆 {w.uv}: <span className={uv.color}>{current.uv_index} ({uv.label})</span></span>
          <span>⏱ {w.updated}: {current.updated_at}</span>
        </div>
      </div>

      {/* Farming Advisories */}
      <div className="crystal-card rounded-2xl border p-6">
        <h2 className="text-lg font-semibold text-[#14331e] mb-4 flex items-center gap-2">
          <span>🌾</span> {w.advisoriesTitle}
        </h2>
        <div className="space-y-3">
          {farming_advisories.map((advisory, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
              <span className="text-sm text-gray-700 dark:text-gray-300">{advisory}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 7-Day Forecast */}
      <div className="crystal-card rounded-2xl border p-6">
        <h2 className="text-lg font-semibold text-[#14331e] mb-4">{w.forecastTitle}</h2>
        <div className="space-y-3">
          {forecast.map((day, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-[#d5f1e0]/65 transition-colors group">
              <div className="w-24">
                <div className="font-medium text-sm text-[#14331e]">{i === 0 ? w.today : day.day}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{day.date}</div>
              </div>
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                {getWeatherIcon(day.condition, 'w-5 h-5')}
                <span className="text-xs hidden sm:block">{day.condition}</span>
              </div>
              <div className="flex items-center gap-1.5 text-blue-500 text-xs">
                <Droplets className="w-3 h-3" />
                <span>{day.rain_probability}%</span>
              </div>
              <div className="text-right">
                <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm">{day.temp_max}°</span>
                <span className="text-gray-400 text-sm"> / {day.temp_min}°</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Extra Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { icon: <Gauge className="w-5 h-5 text-purple-500" />, label: 'Pressure', value: `${current.pressure} hPa`, bg: 'bg-purple-50 dark:bg-purple-900/20' },
          { icon: <Wind className="w-5 h-5 text-blue-500" />, label: 'Wind Speed', value: `${current.wind_speed} km/h`, bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { icon: <Droplets className="w-5 h-5 text-cyan-500" />, label: 'Dew Point', value: `${current.dew_point}°C`, bg: 'bg-cyan-50 dark:bg-cyan-900/20' },
          { icon: <Eye className="w-5 h-5 text-indigo-500" />, label: 'Visibility', value: `${current.visibility} km`, bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
        ].map((stat, i) => (
          <div key={i} className={`${stat.bg} rounded-2xl p-4 border border-gray-100 dark:border-gray-700`}>
            <div className="flex items-center gap-2 mb-2">{stat.icon}<span className="text-xs text-gray-500 dark:text-gray-400">{stat.label}</span></div>
            <div className="font-bold text-gray-800 dark:text-gray-100">{stat.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
