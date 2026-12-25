/**
 * Market Prices Page — Real-time mandi prices with MSP comparison.
 */

import { useEffect, useState, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Minus, Search, RefreshCw,
  AlertTriangle, IndianRupee, BarChart3, Filter
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface MarketPrice {
  crop: string;
  market: string;
  price: number;
  unit: string;
  currency: string;
  msp: number;
  prev_price: number;
  change: number;
  change_pct: number;
  trend: 'up' | 'down' | 'stable';
  trend_icon: string;
  date: string;
  quality: string;
  arrivals: string;
}

interface MarketData {
  prices: MarketPrice[];
  history: { date: string; price: number }[];
  history_crop: string;
  total: number;
  as_of: string;
  disclaimer: string;
}

const CROP_LIST = [
  'All', 'Rice', 'Wheat', 'Maize', 'Cotton', 'Tomato', 'Onion',
  'Groundnut', 'Sugarcane', 'Chilli', 'Turmeric', 'Potato',
  'Soybean', 'Green Gram', 'Black Gram'
];

// ─── SVG Line Chart Component ────────────────────────────────────────────────
function PriceLineChart({ history, cropName }: { history: { date: string; price: number }[]; cropName: string }) {
  const W = 600;
  const H = 160;
  const PAD = { top: 16, right: 16, bottom: 32, left: 56 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const prices = history.map(h => h.price);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const range = maxP - minP || 1;                        // avoid divide-by-zero
  const padRange = range * 0.15;                         // 15% vertical padding
  const lo = minP - padRange;
  const hi = maxP + padRange;

  const xScale = (i: number) => PAD.left + (i / (history.length - 1)) * innerW;
  const yScale = (p: number) => PAD.top + innerH - ((p - lo) / (hi - lo)) * innerH;

  // Build polyline points and SVG path
  const points = history.map((h, i) => ({ x: xScale(i), y: yScale(h.price), ...h }));
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = [
    ...points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`),
    `L${points[points.length - 1].x.toFixed(1)},${(PAD.top + innerH).toFixed(1)}`,
    `L${points[0].x.toFixed(1)},${(PAD.top + innerH).toFixed(1)}`,
    'Z',
  ].join(' ');

  // Y-axis tick values (4 ticks)
  const yTicks = [0, 1, 2, 3].map(i => lo + (i / 3) * (hi - lo));

  return (
    <div className="crystal-card rounded-2xl border p-5">
      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
        📈 7-Day Price Trend — <span className="text-emerald-600 dark:text-emerald-400">{cropName}</span>
        <span className="ml-3 text-xs font-normal text-gray-400">
          ₹{Math.round(minP).toLocaleString('en-IN')} – ₹{Math.round(maxP).toLocaleString('en-IN')}
        </span>
      </h2>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ height: 180 }}
        aria-label={`7-day price trend for ${cropName}`}
      >
        <defs>
          {/* Gradient fill under the line */}
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
          {/* Subtle horizontal grid lines */}
        </defs>

        {/* Horizontal grid lines */}
        {yTicks.map((val, i) => (
          <g key={i}>
            <line
              x1={PAD.left} y1={yScale(val)}
              x2={PAD.left + innerW} y2={yScale(val)}
              stroke="#e5e7eb" strokeWidth="1" strokeDasharray="4 4"
            />
            <text
              x={PAD.left - 6} y={yScale(val) + 4}
              textAnchor="end" fontSize="10" fill="#9ca3af"
            >
              ₹{Math.round(val / 100) * 100}
            </text>
          </g>
        ))}

        {/* Area fill */}
        <path d={areaPath} fill="url(#areaGrad)" />

        {/* Line */}
        <path d={linePath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

        {/* Data points + tooltips */}
        {points.map((p, i) => (
          <g key={i}>
            {/* X-axis label */}
            <text
              x={p.x} y={H - 4}
              textAnchor="middle" fontSize="10" fill="#9ca3af"
            >
              {p.date}
            </text>

            {/* Hover group */}
            <g className="group cursor-pointer">
              {/* Vertical hover line (hidden until hover) */}
              <line
                x1={p.x} y1={PAD.top} x2={p.x} y2={PAD.top + innerH}
                stroke="#10b981" strokeWidth="1" strokeDasharray="3 3"
                opacity="0" className="group-hover:opacity-60 transition-opacity"
              />

              {/* Outer ring */}
              <circle cx={p.x} cy={p.y} r="6" fill="#d1fae5" className="group-hover:r-8" />
              {/* Inner dot */}
              <circle cx={p.x} cy={p.y} r="3.5" fill="#10b981" stroke="white" strokeWidth="1.5" />

              {/* Tooltip box */}
              <g
                transform={`translate(${p.x > W * 0.75 ? p.x - 78 : p.x + 6},${p.y > H * 0.6 ? p.y - 42 : p.y - 8})`}
                opacity="0" className="group-hover:opacity-100 transition-opacity pointer-events-none"
              >
                <rect rx="6" ry="6" width="72" height="32" fill="#1f2937" opacity="0.92" />
                <text x="8" y="13" fontSize="9" fill="#9ca3af">{p.date}</text>
                <text x="8" y="26" fontSize="11" fontWeight="600" fill="#34d399">
                  ₹{Math.round(p.price).toLocaleString('en-IN')}
                </text>
              </g>
            </g>
          </g>
        ))}

        {/* Last price label at end of line */}
        <text
          x={points[points.length - 1].x + 4}
          y={points[points.length - 1].y - 8}
          fontSize="10" fontWeight="600" fill="#10b981"
        >
          ₹{Math.round(prices[prices.length - 1]).toLocaleString('en-IN')}
        </text>
      </svg>
    </div>
  );
}

export default function Market() {
  const { t } = useLanguage();
  const m = t.market;
  const [data, setData] = useState<MarketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCrop, setSelectedCrop] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'price' | 'change' | 'crop'>('crop');

  const fetchData = useCallback(async (crop?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = crop && crop !== 'All' ? `?crop=${crop}` : '';
      const res = await api.get(`/api/market${params}`);
      setData(res.data);
    } catch {
      setError('Failed to load market data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(selectedCrop); }, [selectedCrop, fetchData]);

  const filtered = data?.prices.filter(p =>
    p.crop.toLowerCase().includes(search.toLowerCase()) ||
    p.market.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => {
    if (sortBy === 'price') return b.price - a.price;
    if (sortBy === 'change') return b.change_pct - a.change_pct;
    return a.crop.localeCompare(b.crop);
  }) ?? [];

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14331e]">{m.title}</h1>
          <p className="text-[#2f5b3d] text-sm">
            {data ? `${m.updated}: ${data.as_of} • ${data.total} ${m.entries}` : m.subtitleLoading}
          </p>
        </div>
        <button onClick={() => fetchData(selectedCrop)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm transition-colors">
          <RefreshCw className="w-4 h-4" />
          {m.refresh}
        </button>
      </div>

      {/* Summary Cards */}
      {data && !loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: <IndianRupee className="w-5 h-5 text-emerald-600" />, label: m.avgPrice, value: `₹${Math.round(filtered.reduce((a, b) => a + b.price, 0) / (filtered.length || 1)).toLocaleString('en-IN')}`, sub: m.perQuintal, bg: 'crystal-card border' },
            { icon: <TrendingUp className="w-5 h-5 text-green-600" />, label: m.rising, value: filtered.filter(p => p.trend === 'up').length.toString(), sub: m.commodities, bg: 'crystal-card border' },
            { icon: <TrendingDown className="w-5 h-5 text-red-500" />, label: m.falling, value: filtered.filter(p => p.trend === 'down').length.toString(), sub: m.commodities, bg: 'crystal-card border' },
            { icon: <BarChart3 className="w-5 h-5 text-purple-600" />, label: m.total, value: filtered.length.toString(), sub: m.entries, bg: 'crystal-card border' },
          ].map((card, i) => (
            <div key={i} className={`${card.bg} rounded-2xl p-4 border border-gray-100 dark:border-gray-700`}>
              <div className="flex items-center gap-2 mb-2">{card.icon}<span className="text-xs text-gray-500">{card.label}</span></div>
              <div className="text-xl font-bold text-gray-800 dark:text-gray-100">{card.value}</div>
              <div className="text-xs text-gray-400">{card.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Price History Line Chart (SVG) */}
      {data?.history && data.history.length > 0 && (
        <PriceLineChart history={data.history} cropName={data.history_crop} />
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={m.searchPlaceholder}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#b2dec2] bg-[#eafaf0]/80 text-sm text-[#1d3c27] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <select value={sortBy} onChange={e => setSortBy(e.target.value as any)}
            className="py-2.5 px-3 rounded-xl border border-[#b2dec2] bg-[#eafaf0]/80 text-sm text-[#1d3c27] focus:outline-none">
            <option value="crop">{m.sortCrop}</option>
            <option value="price">{m.sortPrice}</option>
            <option value="change">{m.sortChange}</option>
          </select>
        </div>
      </div>

      {/* Crop Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {CROP_LIST.map(crop => (
          <button key={crop} onClick={() => setSelectedCrop(crop)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              selectedCrop === crop
                ? 'bg-emerald-500 text-white border-emerald-500'
                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-emerald-300'
            }`}>
            {crop}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <TrendingUp className="w-10 h-10 text-emerald-400 mx-auto mb-3 animate-pulse" />
            <p className="text-[#2f5b3d]">{m.loading}</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center py-16 text-center">
          <div>
            <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <p className="text-red-500">{error}</p>
          </div>
        </div>
      ) : (
        <div className="crystal-card rounded-2xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#b2dec2] bg-[#d2f0de]/80">
                  {m.headers.map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold text-[#1d4629] uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                {filtered.slice(0, 40).map((price, i) => (
                  <tr key={i} className="hover:bg-[#dcf4e5]/65 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm">{price.crop}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{price.market}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-gray-900 dark:text-gray-100">
                        ₹{price.price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs text-gray-400 ml-1">/{price.unit}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-sm ${price.price >= price.msp ? 'text-emerald-600' : 'text-red-500'}`}>
                        ₹{price.msp.toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center gap-1 text-sm font-medium ${
                        price.trend === 'up' ? 'text-emerald-600' :
                        price.trend === 'down' ? 'text-red-500' : 'text-gray-500'
                      }`}>
                        {price.trend === 'up' ? <TrendingUp className="w-3.5 h-3.5" /> :
                         price.trend === 'down' ? <TrendingDown className="w-3.5 h-3.5" /> :
                         <Minus className="w-3.5 h-3.5" />}
                        {price.change_pct > 0 ? '+' : ''}{price.change_pct}%
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">{price.quality}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{price.arrivals}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Disclaimer */}
      {data && (
        <div className="flex items-start gap-2 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30">
          <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 dark:text-amber-400">{data.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
