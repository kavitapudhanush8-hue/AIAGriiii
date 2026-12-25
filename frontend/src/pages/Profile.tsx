/**
 * Profile Page — User profile and app settings.
 */

import { useState, useEffect } from 'react';
import { User, MapPin, Phone, Briefcase, Save, CheckCircle2, Settings, Bell, Globe2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { Language } from '../context/LanguageContext';
import api from '../services/api';

const STATES = ['Andhra Pradesh', 'Telangana', 'Karnataka', 'Tamil Nadu', 'Maharashtra', 'Gujarat', 'Rajasthan', 'Punjab', 'Other'];
const CROPS_GROWN = ['Rice', 'Wheat', 'Maize', 'Cotton', 'Tomato', 'Sugarcane', 'Groundnut', 'Onion', 'Chilli', 'Soybean'];
const LAND_SIZES = ['Less than 1 acre', '1-5 acres', '5-10 acres', '10-25 acres', 'More than 25 acres'];

interface ProfileState {
  name: string;
  phone: string;
  state: string;
  district: string;
  landSize: string;
  primaryCrops: string[];
  notifications: boolean;
}

export default function Profile() {
  const { language, setLanguage, t } = useLanguage();
  const pText = t.profile;
  const [profile, setProfile] = useState<ProfileState>({
    name: language === 'te' ? 'రైతు' : 'Farmer',
    phone: '',
    state: 'Andhra Pradesh',
    district: '',
    landSize: '1-5 acres',
    primaryCrops: [],
    notifications: true,
  });
  const [saved, setSaved] = useState(false);

  // Load persisted profile from SQLite backend
  useEffect(() => {
    let active = true;
    api.get('/api/profile')
      .then(res => {
        if (!active || !res.data?.profile) return;
        const p = res.data.profile;
        setProfile({
          name: p.name || 'Farmer',
          phone: p.phone || '',
          state: p.state || 'Andhra Pradesh',
          district: p.district || '',
          landSize: p.landSize || '1-5 acres',
          primaryCrops: Array.isArray(p.primaryCrops) ? p.primaryCrops : [],
          notifications: Boolean(p.notifications),
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const toggleCrop = (crop: string) => {
    setProfile(p => ({
      ...p,
      primaryCrops: p.primaryCrops.includes(crop)
        ? p.primaryCrops.filter(c => c !== crop)
        : [...p.primaryCrops, crop],
    }));
  };

  const handleSave = async () => {
    try {
      await api.put('/api/profile', { ...profile, language });
    } catch {
      // still show feedback if offline
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-4 lg:p-8 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#14331e]">{pText.title}</h1>
        <p className="text-[#2f5b3d] text-sm mt-1">{pText.subtitle}</p>
      </div>

      {/* Profile Card */}
      <div className="bg-gradient-to-br from-[#1f6036] to-[#174828] rounded-3xl p-6 text-white shadow-xl shadow-[#174828]/20">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-3xl shadow-lg">
            🌾
          </div>
          <div>
            <h2 className="text-xl font-bold">{profile.name || pText.farmerFallback}</h2>
            <p className="text-emerald-100 text-sm">{profile.state} {profile.district ? `• ${profile.district}` : ''}</p>
            {profile.landSize && <p className="text-emerald-200 text-xs mt-0.5">{profile.landSize} {pText.farmlandSuffix}</p>}
          </div>
        </div>
        {profile.primaryCrops.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {profile.primaryCrops.map(crop => (
              <span key={crop} className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-medium">{crop}</span>
            ))}
          </div>
        )}
      </div>

      {/* Personal Info */}
      <div className="crystal-card rounded-2xl border p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#183b24] flex items-center gap-2">
          <User className="w-4 h-4 text-[#1f6b3a]" />
          {pText.personalInfo}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[#2f5b3d] mb-1 block">{pText.fullName}</label>
            <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
              placeholder={pText.namePlaceholder}
              className="w-full px-3 py-2.5 rounded-xl border border-[#8ec6a3] bg-[#effcf4] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-[#13331e]" />
          </div>
          <div>
            <label className="text-xs font-medium text-[#2f5b3d] mb-1 block">{pText.phone}</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#417353]" />
              <input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                placeholder="+91 XXXXX XXXXX"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#8ec6a3] bg-[#effcf4] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-[#13331e]" />
            </div>
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="crystal-card rounded-2xl border p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#183b24] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#1f6b3a]" />
          {pText.location}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[#2f5b3d] mb-1 block">{pText.state}</label>
            <select value={profile.state} onChange={e => setProfile(p => ({ ...p, state: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#8ec6a3] bg-[#effcf4] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-[#13331e]">
              {STATES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#2f5b3d] mb-1 block">{pText.district}</label>
            <input value={profile.district} onChange={e => setProfile(p => ({ ...p, district: e.target.value }))}
              placeholder={pText.districtPlaceholder}
              className="w-full px-3 py-2.5 rounded-xl border border-[#8ec6a3] bg-[#effcf4] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-[#13331e]" />
          </div>
        </div>
      </div>

      {/* Farm Info */}
      <div className="crystal-card rounded-2xl border p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#183b24] flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-[#1f6b3a]" />
          {pText.farmInfo}
        </h2>

        <div>
          <label className="text-xs font-medium text-[#2f5b3d] mb-2 block">{pText.landSize}</label>
          <div className="flex flex-wrap gap-2">
            {LAND_SIZES.map(size => (
              <button key={size} onClick={() => setProfile(p => ({ ...p, landSize: size }))}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  profile.landSize === size
                    ? 'bg-[#1d5932] text-[#f2fff6] border-[#144023]'
                    : 'bg-[#e6f9ed] border-[#96cca9] text-[#1d4c2c] hover:bg-[#cdeed9]'
                }`}>
                {size}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-[#2f5b3d] mb-2 block">{pText.primaryCrops}</label>
          <div className="flex flex-wrap gap-2">
            {CROPS_GROWN.map(crop => (
              <button key={crop} onClick={() => toggleCrop(crop)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  profile.primaryCrops.includes(crop)
                    ? 'bg-[#1d5932] text-[#f2fff6] border-[#144023]'
                    : 'bg-[#e6f9ed] border-[#96cca9] text-[#1d4c2c] hover:bg-[#cdeed9]'
                }`}>
                {crop}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Settings */}
      <div className="crystal-card rounded-2xl border p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#183b24] flex items-center gap-2">
          <Settings className="w-4 h-4 text-[#1f6b3a]" />
          {pText.appSettings}
        </h2>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe2 className="w-4 h-4 text-[#1f6b3a]" />
            <div>
              <p className="text-sm font-semibold text-[#163821]">{pText.language}</p>
              <p className="text-xs text-[#366144]">{pText.languageDesc}</p>
            </div>
          </div>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value as Language)}
            className="px-3 py-2 rounded-lg border border-[#8ec6a3] bg-[#effcf4] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 text-[#13331e]"
          >
            <option value="en">English</option>
            <option value="te">Telugu (తెలుగు)</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bell className="w-4 h-4 text-[#9c6b1c]" />
            <div>
              <p className="text-sm font-semibold text-[#163821]">{pText.notifications}</p>
              <p className="text-xs text-[#366144]">{pText.notificationsDesc}</p>
            </div>
          </div>
          <button onClick={() => setProfile(p => ({ ...p, notifications: !p.notifications }))}
            className={`relative w-11 h-6 rounded-full transition-colors ${profile.notifications ? 'bg-[#1f6b3a]' : 'bg-[#a4cab2]'}`}>
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${profile.notifications ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </div>

      {/* Save Button */}
      <button onClick={handleSave}
        className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1f6036] to-[#174828] text-white font-bold text-sm hover:from-[#1a522d] hover:to-[#123b20] transition-all shadow-lg shadow-[#174828]/25 flex items-center justify-center gap-2">
        {saved ? <><CheckCircle2 className="w-5 h-5" />{pText.savedBtn}</> : <><Save className="w-5 h-5" />{pText.saveBtn}</>}
      </button>
    </div>
  );
}
