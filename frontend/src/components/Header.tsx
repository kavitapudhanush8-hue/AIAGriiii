/**
 * Header with live backend health status.
 */
import { Menu, Wifi, WifiOff, Sprout } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { checkHealth } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface HeaderProps { onMenuToggle: () => void; }

export default function Header({ onMenuToggle }: HeaderProps) {
  const location = useLocation();
  const { language, setLanguage, t } = useLanguage();
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      try { await checkHealth(); if (active) setIsOnline(true); }
      catch { if (active) setIsOnline(false); }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => { active = false; clearInterval(interval); };
  }, []);
  return (
    <header className="farmer-header sticky top-0 z-30 flex h-[68px] shrink-0 items-center gap-2 border-b border-[#b6dfc5] px-4 sm:px-6">
      <button onClick={onMenuToggle} className="mr-1 rounded-xl p-2 text-[#3c694a] hover:bg-[#c8edd6]/80 lg:hidden" aria-label={t.openNav}><Menu size={21}/></button>
      <div className="flex flex-1 items-center gap-2 min-w-0">
        <Sprout size={17} className="hidden text-[#3f7a50] sm:block shrink-0"/>
        <h2 className="truncate text-[15px] font-bold text-[#1f3e28]">{t.pageTitles[location.pathname] || 'AgriBot'}</h2>
      </div>
      {/* Quick language toggle */}
      <div className="inline-flex items-center rounded-full border border-[#9ed4b1] bg-[#d8f4e2]/85 p-0.5 text-[11px] font-bold">
        <button
          onClick={() => setLanguage('en')}
          className={`rounded-full px-2.5 py-1 transition ${language === 'en' ? 'bg-[#1d5932] text-[#f2fff6] shadow-sm' : 'text-[#245935] hover:bg-[#bfe8ce]/70'}`}
        >
          EN
        </button>
        <button
          onClick={() => setLanguage('te')}
          className={`rounded-full px-2.5 py-1 transition ${language === 'te' ? 'bg-[#1d5932] text-[#f2fff6] shadow-sm' : 'text-[#245935] hover:bg-[#bfe8ce]/70'}`}
        >
          తెలుగు
        </button>
      </div>
      <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-sm ${isOnline === true ? 'border-[#9ed4b1] bg-[#cef0da]/85 text-[#245935]' : isOnline === false ? 'border-[#e6c4b5] bg-[#fceae2]/90 text-[#9c4c33]' : 'border-[#b8dec6] bg-[#dcf4e5]/80 text-[#4f735a]'}`}>
        {isOnline === true ? <Wifi size={13}/> : isOnline === false ? <WifiOff size={13}/> : <span className="h-2 w-2 animate-pulse rounded-full bg-[#6da37e]"/>}
        <span className="hidden sm:inline">{isOnline === true ? t.servicesConnected : isOnline === false ? t.serviceUnavailable : t.checkingServices}</span>
      </div>
    </header>
  );
}
