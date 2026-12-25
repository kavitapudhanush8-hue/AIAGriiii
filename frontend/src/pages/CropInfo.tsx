/**
 * Crop Information Page — Browse and search the crop knowledge base.
 */

import { useState, useEffect } from 'react';
import { BookOpen, Search, ChevronDown, ChevronUp, Droplets, Thermometer, Sprout, Bug, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface Crop {
  name: string;
  scientific_name?: string;
  telugu_name?: string;
  category?: string;
  description?: string;
  soil?: { type?: string[]; ph_min?: number; ph_max?: number; notes?: string };
  climate?: { temperature_min?: number; temperature_max?: number; rainfall_min?: number; rainfall_max?: number; rainfall_unit?: string };
  water?: { requirement?: string; irrigation_method?: string[]; notes?: string };
  sowing?: { season?: string[]; seed_rate?: string; spacing?: string; method?: string[] };
  fertilizers?: { nitrogen?: string; phosphorus?: string; potassium?: string; schedule?: string[]; micronutrients?: string };
  pests?: Array<{ name: string; symptoms?: string; management?: string }>;
  diseases?: Array<{ name: string; pathogen?: string; symptoms?: string; management?: string }>;
  harvesting?: { indicators?: string; yield?: string; post_harvest?: string; method?: string[] };
  varieties?: string[];
  precautions?: string[];
}

const CATEGORY_COLORS: Record<string, string> = {
  cereal: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  vegetable: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  cash_crop: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  oilseed: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  pulse: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
};

function Section({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-[#d5f1e0]/75 hover:bg-[#c8ecd6]/85 transition-colors text-left">
        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{title}</span>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {open && <div className="px-4 py-4 bg-[#e8faf0]/65">{children}</div>}
    </div>
  );
}

function CropCard({ crop, onSelect }: { crop: Crop; onSelect: () => void }) {
  return (
    <button onClick={onSelect}
      className="crystal-card text-left rounded-2xl border p-5 hover:border-emerald-400 transition-all group">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-bold text-gray-800 dark:text-gray-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            {crop.name}
          </h3>
          <p className="text-xs text-gray-400 italic">{crop.scientific_name}</p>
          {crop.telugu_name && <p className="text-xs text-gray-500 mt-0.5">{crop.telugu_name}</p>}
        </div>
        {crop.category && (
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${CATEGORY_COLORS[crop.category] || 'bg-gray-100 text-gray-600'}`}>
            {crop.category.replace('_', ' ')}
          </span>
        )}
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{crop.description}</p>
      {crop.harvesting?.yield && (
        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-2">📊 Yield: {crop.harvesting.yield}</p>
      )}
    </button>
  );
}

function CropDetail({ crop }: { crop: Crop }) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="p-5 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl text-white shadow-lg shadow-emerald-500/20">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-1">{crop.name}</h2>
            {crop.scientific_name && <p className="text-emerald-100 text-sm italic">{crop.scientific_name}</p>}
            {crop.telugu_name && <p className="text-emerald-200 text-sm">{crop.telugu_name}</p>}
          </div>
          {crop.category && (
            <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-medium">
              {crop.category.replace('_', ' ')}
            </span>
          )}
        </div>
        {crop.description && <p className="mt-3 text-emerald-100 text-sm leading-relaxed">{crop.description}</p>}
        <div className="flex flex-wrap gap-4 mt-4 text-sm">
          {crop.climate && (
            <span>🌡️ {crop.climate.temperature_min}–{crop.climate.temperature_max}°C</span>
          )}
          {crop.harvesting?.yield && <span>📊 {crop.harvesting.yield}</span>}
          {crop.soil && <span>⚗️ pH {crop.soil.ph_min}–{crop.soil.ph_max}</span>}
        </div>
      </div>

      {/* Soil */}
      {crop.soil && (
        <Section title="🌍 Soil Requirements" defaultOpen>
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            {crop.soil.type && <p><strong>Types:</strong> {crop.soil.type.join(', ')}</p>}
            <p><strong>pH Range:</strong> {crop.soil.ph_min}–{crop.soil.ph_max} (ideal: {(((crop.soil.ph_min || 6) + (crop.soil.ph_max || 7)) / 2).toFixed(1)})</p>
            {crop.soil.notes && <p className="text-gray-500 italic">{crop.soil.notes}</p>}
          </div>
        </Section>
      )}

      {/* Sowing */}
      {crop.sowing && (
        <Section title="🌱 Sowing & Planting" defaultOpen>
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            {crop.sowing.season && <p><strong>Seasons:</strong> {crop.sowing.season.join('; ')}</p>}
            {crop.sowing.method && <p><strong>Method:</strong> {crop.sowing.method.join(', ')}</p>}
            {crop.sowing.seed_rate && <p><strong>Seed Rate:</strong> {crop.sowing.seed_rate}</p>}
            {crop.sowing.spacing && <p><strong>Spacing:</strong> {crop.sowing.spacing}</p>}
          </div>
        </Section>
      )}

      {/* Fertilizers */}
      {crop.fertilizers && (
        <Section title="🧪 Fertilizer Schedule">
          <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
            <div className="grid grid-cols-3 gap-3">
              {[['N', crop.fertilizers.nitrogen], ['P', crop.fertilizers.phosphorus], ['K', crop.fertilizers.potassium]].map(([label, val]) => val && (
                <div key={label} className="text-center p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30">
                  <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{label}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{val}</div>
                </div>
              ))}
            </div>
            {crop.fertilizers.schedule && (
              <div>
                <p className="font-medium text-gray-700 dark:text-gray-300 mb-2">Application Schedule:</p>
                {crop.fertilizers.schedule.map((s, i) => <p key={i} className="mb-1">• {s}</p>)}
              </div>
            )}
            {crop.fertilizers.micronutrients && <p className="italic text-gray-500">{crop.fertilizers.micronutrients}</p>}
          </div>
        </Section>
      )}

      {/* Water */}
      {crop.water && (
        <Section title="💧 Irrigation">
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            {crop.water.requirement && <p><strong>Requirement:</strong> {crop.water.requirement}</p>}
            {crop.water.irrigation_method && <p><strong>Methods:</strong> {crop.water.irrigation_method.join(', ')}</p>}
            {crop.water.notes && <p className="italic">{crop.water.notes}</p>}
          </div>
        </Section>
      )}

      {/* Pests */}
      {crop.pests && crop.pests.length > 0 && (
        <Section title={`🐛 Pest Management (${crop.pests.length} pests)`}>
          <div className="space-y-4">
            {crop.pests.map((pest, i) => (
              <div key={i} className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/30">
                <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-1">{pest.name}</p>
                {pest.symptoms && <p className="text-xs text-gray-600 dark:text-gray-400 mb-1"><strong>Symptoms:</strong> {pest.symptoms}</p>}
                {pest.management && <p className="text-xs text-gray-600 dark:text-gray-400"><strong>Management:</strong> {pest.management}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Diseases */}
      {crop.diseases && crop.diseases.length > 0 && (
        <Section title={`🔬 Disease Management (${crop.diseases.length} diseases)`}>
          <div className="space-y-4">
            {crop.diseases.map((disease, i) => (
              <div key={i} className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/30">
                <p className="font-semibold text-red-800 dark:text-red-300 text-sm mb-1">{disease.name}</p>
                {disease.pathogen && <p className="text-xs text-gray-500 italic mb-1">{disease.pathogen}</p>}
                {disease.symptoms && <p className="text-xs text-gray-600 dark:text-gray-400 mb-1"><strong>Symptoms:</strong> {disease.symptoms}</p>}
                {disease.management && <p className="text-xs text-gray-600 dark:text-gray-400"><strong>Management:</strong> {disease.management}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Harvesting */}
      {crop.harvesting && (
        <Section title="🌾 Harvesting">
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            {crop.harvesting.indicators && <p><strong>Indicators:</strong> {crop.harvesting.indicators}</p>}
            {crop.harvesting.method && <p><strong>Method:</strong> {crop.harvesting.method.join(', ')}</p>}
            {crop.harvesting.yield && <p><strong>Yield:</strong> {crop.harvesting.yield}</p>}
            {crop.harvesting.post_harvest && <p><strong>Post-harvest:</strong> {crop.harvesting.post_harvest}</p>}
          </div>
        </Section>
      )}

      {/* Varieties */}
      {crop.varieties && crop.varieties.length > 0 && (
        <Section title="🌿 Recommended Varieties">
          <div className="flex flex-wrap gap-2">
            {crop.varieties.map((v, i) => (
              <span key={i} className="px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-xs font-medium border border-emerald-100 dark:border-emerald-800/30">
                {v}
              </span>
            ))}
          </div>
        </Section>
      )}

      {/* Precautions */}
      {crop.precautions && crop.precautions.length > 0 && (
        <Section title="⚠️ Precautions">
          <div className="space-y-2">
            {crop.precautions.map((p, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>{p}</span>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

export default function CropInfo() {
  const { t } = useLanguage();
  const ci = t.cropInfo;
  const [crops, setCrops] = useState<string[]>([]);
  const [selectedCrop, setSelectedCrop] = useState<Crop | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);

  useEffect(() => {
    api.get('/api/crops').then(res => {
      setCrops(res.data.crops);
      setListLoading(false);
    }).catch(() => setListLoading(false));
  }, []);

  const handleSelect = async (cropName: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/api/crops/${cropName}`);
      setSelectedCrop(res.data.crop);
    } catch {}
    finally { setLoading(false); }
  };

  const filtered = crops.filter(c => c.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#14331e]">{ci.title}</h1>
        <p className="text-[#2f5b3d] text-sm mt-1">{ci.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Crop List */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={ci.searchPlaceholder}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#b2dec2] bg-[#eafaf0]/80 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-[#1d3c27]"
            />
          </div>

          {listLoading ? (
            <div className="text-center py-8 text-[#2f5b3d]">{ci.loadingList}</div>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {filtered.length === 0 ? (
                <div className="text-center py-6 text-[#2f5b3d] text-sm">{ci.noCrops}</div>
              ) : filtered.map(name => (
                <button key={name} onClick={() => handleSelect(name)}
                  className={`text-left px-4 py-3 rounded-xl border transition-all ${
                    selectedCrop?.name === name
                      ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/20'
                      : 'bg-[#e2f6ea]/80 border-[#b2dec2] text-[#285035] hover:border-emerald-400 hover:bg-[#d2f0de]'
                  }`}>
                  <span className="font-medium">{name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Crop Detail */}
        <div className="lg:col-span-2">
          {loading && (
            <div className="crystal-card flex items-center justify-center h-64 rounded-2xl border">
              <div className="text-center">
                <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-[#2f5b3d] text-sm">{ci.loadingDetail}</p>
              </div>
            </div>
          )}

          {!loading && !selectedCrop && (
            <div className="crystal-card flex flex-col items-center justify-center h-64 rounded-2xl border p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-4">
                <BookOpen className="w-8 h-8 text-emerald-500" />
              </div>
              <h2 className="text-lg font-bold text-[#183b24] mb-1">{ci.selectTitle}</h2>
              <p className="text-[#355e41] text-sm">{ci.selectDesc}</p>
            </div>
          )}

          {!loading && selectedCrop && <CropDetail crop={selectedCrop} />}
        </div>
      </div>
    </div>
  );
}
