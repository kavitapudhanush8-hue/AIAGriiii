/**
 * AgriBot — Indian Farmer Assistant dashboard.
 * Presentation-only redesign: existing routes and API services remain unchanged.
 */
import {
  ArrowUpRight, BookOpen, Bug, CloudSun, Droplets, Leaf, MapPin,
  MessageCircle, Sprout, TrendingUp, Wheat, Sun, ChevronRight,
  Tractor, ShieldCheck, Languages, ClipboardList
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const toolPaths = [
  { path: '/chat', icon: MessageCircle },
  { path: '/crop-recommendation', icon: Sprout },
  { path: '/disease-detection', icon: Bug },
  { path: '/weather', icon: CloudSun },
  { path: '/market', icon: TrendingUp },
  { path: '/crop-info', icon: BookOpen },
];

const cropSymbols = ['🌾', '🌶️', '☁️', '🥜'];

export default function Dashboard() {
  const { t } = useLanguage();
  const d = t.dashboard;
  return (
    <div className="farmer-dashboard mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-9 lg:py-8">
      <section className="farmer-hero relative isolate overflow-hidden rounded-[28px]">
        <img
          src="/images/andhra-paddy-farmer.png"
          alt="Farmer inspecting healthy paddy plants in a green field"
          className="absolute inset-0 z-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#102f20]/95 via-[#173c27]/80 to-[#173c27]/15" />
        <div className="relative z-20 max-w-2xl px-6 py-9 sm:px-9 sm:py-12 lg:px-12 lg:py-14">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#e5f4df] backdrop-blur-sm">
            <Wheat size={15} /> {d.badge}
          </div>
          <p className="mb-2 text-sm font-medium text-[#d4e8c8]">{d.greeting}</p>
          <h1 className="max-w-xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-[44px]">
            {d.heroTitle}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-[#e0eadb] sm:text-base">
            {d.heroDesc}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/chat" className="inline-flex items-center gap-2 rounded-xl bg-[#d9edbd] px-5 py-3 text-sm font-bold text-[#183d27] shadow-lg transition hover:bg-white">
              {d.askBtn} <ArrowUpRight size={17} />
            </Link>
            <Link to="/crop-recommendation" className="inline-flex items-center gap-2 rounded-xl border border-white/45 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20">
              {d.guidanceBtn}
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#e4eddf]">
            <span className="inline-flex items-center gap-1.5"><Languages size={14}/> {d.languagesLabel}</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14}/> {d.farmerFocused}</span>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="farmer-eyebrow">{d.deskEyebrow}</p>
            <h2 className="farmer-section-title">{d.deskTitle}</h2>
          </div>
          <span className="text-xs text-[#4f735a]">{d.deskHint}</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {d.tools.map((tool, i) => {
            const { path, icon: Icon } = toolPaths[i];
            return (
              <Link key={path} to={path} className="farmer-tool-card crystal-card group flex min-h-[142px] items-start gap-4 rounded-2xl border p-5 transition duration-200 hover:-translate-y-0.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#c9edd6]/90 text-[#2a5f39] transition group-hover:bg-[#b5e4c6]">
                  <Icon size={22} strokeWidth={1.8}/>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1d3c27]">{tool.title}</span>
                    <ArrowUpRight size={16} className="shrink-0 text-[#5d8769] transition group-hover:text-[#235732]"/>
                  </span>
                  <span className="mt-1 block text-sm leading-5 text-[#496d54]">{tool.subtitle}</span>
                  <span className="mt-3 inline-block rounded-full bg-[#cdeed8]/85 px-2.5 py-1 text-[11px] font-medium text-[#2f633e]">{tool.tag}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_1fr]">
        <div className="crystal-card rounded-2xl border p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="farmer-eyebrow">{d.guideEyebrow}</p>
              <h2 className="farmer-section-title">{d.guideTitle}</h2>
              <p className="mt-1 text-sm text-[#4c7157]">{d.guideDesc}</p>
            </div>
            <span className="rounded-xl bg-[#c9edd6]/85 p-2.5 text-[#2d623c]"><Wheat size={20}/></span>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {d.crops.map((crop, i) => (
              <Link to="/crop-info" key={crop.name} className="flex items-center gap-3 rounded-xl border border-[#b6dfc5]/80 bg-[#edfbf2]/55 p-3 transition hover:border-[#80be96] hover:bg-[#f2fdf6]/80">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#cbeed8]/85 text-2xl">{cropSymbols[i]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[#1f3f29]">{crop.name} <span className="text-xs font-normal text-[#567d62]">· {crop.local}</span></span>
                  <span className="mt-0.5 block text-xs text-[#4f735a]">{crop.note}</span>
                </span>
                <ChevronRight size={16} className="text-[#5e8b6b]"/>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-[#a9d9b9] bg-[#c9ecd6]/78 p-5 shadow-[0_8px_24px_rgba(32,92,54,0.07)] backdrop-blur-md sm:p-6">
            <div className="flex items-center gap-2 text-[#2d663e]"><MapPin size={17}/><span className="text-xs font-bold uppercase tracking-[0.12em]">{d.localUpdatesLabel}</span></div>
            <h3 className="mt-3 text-xl font-semibold text-[#1f3e28]">{d.localUpdatesTitle}</h3>
            <p className="mt-2 text-sm leading-6 text-[#466b51]">{d.localUpdatesDesc}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to="/weather" className="flex items-center justify-center gap-2 rounded-xl border border-[#a8d8b8] bg-[#e9faf0]/85 px-3 py-3 text-sm font-semibold text-[#285d38] shadow-sm transition hover:bg-[#f4fef8]"><CloudSun size={17}/> {d.weatherBtn}</Link>
              <Link to="/market" className="flex items-center justify-center gap-2 rounded-xl border border-[#a8d8b8] bg-[#e9faf0]/85 px-3 py-3 text-sm font-semibold text-[#285d38] shadow-sm transition hover:bg-[#f4fef8]"><TrendingUp size={17}/> {d.marketBtn}</Link>
            </div>
          </div>
          <div className="crystal-card rounded-2xl border p-5">
            <div className="flex items-center gap-2"><ClipboardList size={18} className="text-[#367048]"/><h3 className="font-semibold text-[#1f3f29]">{d.routineTitle}</h3></div>
            <ul className="mt-3 space-y-2.5 text-sm text-[#4a6f55]">
              <li className="flex gap-2"><Droplets size={16} className="mt-0.5 shrink-0 text-[#41825a]"/> {d.routineItems[0]}</li>
              <li className="flex gap-2"><Leaf size={16} className="mt-0.5 shrink-0 text-[#41825a]"/> {d.routineItems[1]}</li>
              <li className="flex gap-2"><Sun size={16} className="mt-0.5 shrink-0 text-[#9c7a38]"/> {d.routineItems[2]}</li>
              <li className="flex gap-2"><Tractor size={16} className="mt-0.5 shrink-0 text-[#41825a]"/> {d.routineItems[3]}</li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="mt-8 border-t border-[#b4dfc3] py-5 text-center text-xs text-[#4f785b]">
        {d.footer}
      </footer>
    </div>
  );
}
