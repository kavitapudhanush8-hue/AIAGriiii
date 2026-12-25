/**
 * Farmer-friendly navigation for AgriBot.
 */
import { NavLink } from 'react-router-dom';
import {
  Home, MessageCircle, Sprout, Bug, CloudSun, TrendingUp,
  BookOpen, User, Wheat, X, MapPinned
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface SidebarProps { isOpen: boolean; onClose: () => void; }

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { t } = useLanguage();
  const navItems = [
    { name: t.nav.overview, path: '/', icon: Home },
    { name: t.nav.chat, path: '/chat', icon: MessageCircle },
    { name: t.nav.cropRecommendation, path: '/crop-recommendation', icon: Sprout },
    { name: t.nav.diseaseDetection, path: '/disease-detection', icon: Bug },
    { name: t.nav.weather, path: '/weather', icon: CloudSun },
    { name: t.nav.market, path: '/market', icon: TrendingUp },
    { name: t.nav.cropInfo, path: '/crop-info', icon: BookOpen },
    { name: t.nav.profile, path: '/profile', icon: User },
  ];

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-40 bg-[#152719]/45 backdrop-blur-sm lg:hidden" onClick={onClose}/>}
      <aside className={`farmer-sidebar fixed left-0 top-0 z-50 flex h-full w-[276px] flex-col border-r border-[#b2dec2] transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="border-b border-[#bae2c8] px-5 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#275a35] text-[#ecfff2] shadow-sm"><Wheat size={23}/></div>
              <div>
                <h1 className="text-[21px] font-bold tracking-tight text-[#1e4229]">AgriBot</h1>
                <p className="text-[11px] font-medium tracking-wide text-[#4f7c5c]">{t.brandSubtitle}</p>
              </div>
            </div>
            <button onClick={onClose} className="rounded-lg p-1.5 text-[#4f755a] hover:bg-[#c8edd6]/80 lg:hidden" aria-label={t.closeNav}><X size={19}/></button>
          </div>
        </div>

        <div className="px-5 pb-2 pt-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5e8a6b]">{t.farmerServices}</p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-5">
          {navItems.map(({ name, path, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/'} onClick={onClose}
              className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-semibold transition ${isActive ? 'border border-[#9fd4b2] bg-[#c7edd5]/85 text-[#1c4b2b] shadow-sm' : 'border border-transparent text-[#3d6449] hover:bg-[#d1f1dd]/70 hover:text-[#1f4c2d]'}`}>
              <Icon size={18} strokeWidth={1.9} className="shrink-0 opacity-85"/>
              <span>{name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#bae2c8] p-4">
          <div className="rounded-2xl border border-[#addbb9] bg-[#cdeed8]/75 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-[#2d663e]"><MapPinned size={15}/><span className="text-xs font-bold">{t.madeForIndia}</span></div>
            <p className="mt-2 text-xs leading-5 text-[#4a6f55]">{t.madeForIndiaDesc}</p>
            <p className="mt-3 text-[10px] font-medium text-[#5e8569]">{t.madeForIndiaFooter}</p>
          </div>
        </div>
      </aside>
    </>
  );
}
