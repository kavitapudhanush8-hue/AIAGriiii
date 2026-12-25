/**
 * Crop Recommendation Page — Input soil/climate parameters to get crop suggestions.
 */

import { useState } from 'react';
import { Sprout, Loader2, AlertTriangle, Info, ChevronDown, BarChart2, Star } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface Recommendation {
  name: string;
  emoji: string;
  category: string;
  description: string;
  score: number;
  confidence: 'High' | 'Medium' | 'Low';
  tips: string[];
}

interface RecommendResponse {
  recommendations: Recommendation[];
  method: string;
  note: string;
}

const PARAM_DEFAULTS = {
  nitrogen: 80,
  phosphorus: 40,
  potassium: 40,
  temperature: 28,
  humidity: 65,
  ph: 6.5,
  rainfall: 100,
};

const PARAMS = [
  { key: 'nitrogen', label: 'Nitrogen (N)', unit: 'kg/ha', min: 0, max: 200, icon: '🌿', desc: 'Amount of nitrogen in soil' },
  { key: 'phosphorus', label: 'Phosphorus (P)', unit: 'kg/ha', min: 0, max: 150, icon: '🧡', desc: 'Phosphorus content of soil' },
  { key: 'potassium', label: 'Potassium (K)', unit: 'kg/ha', min: 0, max: 150, icon: '💛', desc: 'Potassium content of soil' },
  { key: 'temperature', label: 'Temperature', unit: '°C', min: 5, max: 50, icon: '🌡️', desc: 'Average temperature' },
  { key: 'humidity', label: 'Humidity', unit: '%', min: 10, max: 100, icon: '💧', desc: 'Relative humidity' },
  { key: 'ph', label: 'Soil pH', unit: '', min: 3.5, max: 9.5, step: 0.1, icon: '⚗️', desc: 'Soil acidity/alkalinity (6-7 is ideal)' },
  { key: 'rainfall', label: 'Rainfall', unit: 'cm/year', min: 20, max: 300, icon: '🌧️', desc: 'Annual rainfall in your area' },
];

const CONFIDENCE_COLORS: Record<string, string> = {
  High: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  Low: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-400',
};

const CATEGORY_COLORS: Record<string, string> = {
  cereal: 'bg-yellow-100 text-yellow-700',
  vegetable: 'bg-green-100 text-green-700',
  cash_crop: 'bg-purple-100 text-purple-700',
  oilseed: 'bg-orange-100 text-orange-700',
  pulse: 'bg-blue-100 text-blue-700',
};

// Preset soil profiles
const PRESETS = [
  { name: 'Red Soil (AP)', values: { nitrogen: 60, phosphorus: 30, potassium: 35, temperature: 30, humidity: 55, ph: 6.5, rainfall: 80 } },
  { name: 'Black Cotton Soil', values: { nitrogen: 80, phosphorus: 45, potassium: 55, temperature: 28, humidity: 65, ph: 7.5, rainfall: 90 } },
  { name: 'Alluvial Soil', values: { nitrogen: 90, phosphorus: 50, potassium: 50, temperature: 26, humidity: 70, ph: 7.0, rainfall: 120 } },
  { name: 'Sandy Loam', values: { nitrogen: 50, phosphorus: 35, potassium: 30, temperature: 30, humidity: 50, ph: 6.0, rainfall: 60 } },
];

export default function CropRecommendation() {
  const { t } = useLanguage();
  const r = t.cropRec;
  const [params, setParams] = useState<Record<string, number>>(PARAM_DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RecommendResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const res = await api.post('/api/crops/recommend', params);
      setResults(res.data);
    } catch {
      setError('Failed to get recommendations. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#14331e]">{r.title}</h1>
        <p className="text-[#2f5b3d] text-sm mt-1">
          {r.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Input Form */}
        <div className="lg:col-span-2 space-y-5">
          {/* Preset Profiles */}
          <div className="crystal-card rounded-2xl border p-5">
            <h2 className="text-sm font-semibold text-[#183b24] mb-3">{r.quickPresets}</h2>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map(preset => (
                <button key={preset.name} onClick={() => setParams(preset.values)}
                  className="text-left px-3 py-2 rounded-xl text-xs border border-gray-200 dark:border-gray-700 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all text-gray-600 dark:text-gray-400">
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Parameters Form */}
          <form onSubmit={handleSubmit} className="crystal-card rounded-2xl border p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#183b24]">{r.paramsTitle}</h2>
            {PARAMS.map(param => (
              <div key={param.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                    <span>{param.icon}</span>
                    {param.label}
                  </label>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {params[param.key]}{param.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={param.min}
                  max={param.max}
                  step={(param as any).step || 1}
                  value={params[param.key]}
                  onChange={e => setParams(prev => ({ ...prev, [param.key]: parseFloat(e.target.value) }))}
                  className="w-full h-2 rounded-full appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #10b981 0%, #10b981 ${((params[param.key] - param.min) / (param.max - param.min)) * 100}%, #e5e7eb ${((params[param.key] - param.min) / (param.max - param.min)) * 100}%, #e5e7eb 100%)`
                  }}
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>{param.min}{param.unit}</span>
                  <span className="text-gray-500 italic">{param.desc}</span>
                  <span>{param.max}{param.unit}</span>
                </div>
              </div>
            ))}

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white font-semibold text-sm hover:from-emerald-600 hover:to-green-700 disabled:opacity-60 transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 mt-2">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" />{r.analyzing}</> : <><Sprout className="w-4 h-4" />{r.submit}</>}
            </button>
          </form>
        </div>

        {/* Results */}
        <div className="lg:col-span-3 space-y-4">
          {!results && !loading && !error && (
            <div className="crystal-card flex flex-col items-center justify-center h-full min-h-[300px] text-center p-8 rounded-2xl border">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30 flex items-center justify-center mb-4">
                <Sprout className="w-10 h-10 text-emerald-500" />
              </div>
              <h2 className="text-xl font-bold text-[#183b24] mb-2">{r.readyTitle}</h2>
              <p className="text-[#355e41] max-w-xs text-sm">{r.readyDesc}</p>
            </div>
          )}

          {loading && (
            <div className="crystal-card flex items-center justify-center h-full min-h-[300px] rounded-2xl border">
              <div className="text-center">
                <Loader2 className="w-10 h-10 text-emerald-500 mx-auto mb-3 animate-spin" />
                <p className="text-[#2f5b3d]">{r.loadingText}</p>
              </div>
            </div>
          )}

          {error && (
            <div className="crystal-card flex items-center justify-center p-8 rounded-2xl border border-red-200/80">
              <div className="text-center">
                <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
                <p className="text-red-500 text-sm">{error}</p>
              </div>
            </div>
          )}

          {results && (
            <>
              {results.recommendations.map((rec, i) => (
                <div key={rec.name} className={`crystal-card rounded-2xl border overflow-hidden ${
                  i === 0 ? 'border-emerald-300 dark:border-emerald-700 ring-2 ring-emerald-500/20' : 'border-gray-200 dark:border-gray-700'
                }`}>
                  {i === 0 && (
                    <div className="bg-gradient-to-r from-emerald-500 to-green-600 px-4 py-2 flex items-center gap-2">
                      <Star className="w-4 h-4 text-white fill-white" />
                      <span className="text-white text-xs font-semibold">{r.topRec}</span>
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-3xl">{rec.emoji}</div>
                        <div>
                          <h3 className="font-bold text-gray-800 dark:text-gray-100 text-lg">{rec.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[rec.category] || 'bg-gray-100 text-gray-600'}`}>
                              {rec.category.replace('_', ' ')}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CONFIDENCE_COLORS[rec.confidence]}`}>
                              {rec.confidence} {r.matchSuffix}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-[#1f6b3a]">{rec.score}%</div>
                        <div className="text-xs text-[#355e41]">{r.suitability}</div>
                      </div>
                    </div>

                    {/* Score bar */}
                    <div className="mb-4">
                      <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all"
                          style={{ width: `${rec.score}%` }} />
                      </div>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{rec.description}</p>

                    <div>
                      <h4 className="text-xs font-semibold text-[#2f5b3d] uppercase mb-2">{r.tipsTitle}</h4>
                      <div className="space-y-1.5">
                        {rec.tips.map((tip, j) => (
                          <div key={j} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <span className="text-emerald-500 font-bold mt-0.5">•</span>
                            <span>{tip}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex items-start gap-2 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30">
                <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-700 dark:text-blue-400">{results.note}</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
