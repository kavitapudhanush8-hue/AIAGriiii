/**
 * Profile Page — User profile and app settings.
 */

import { useState, useEffect, useRef } from 'react';
import {
  User, MapPin, Phone, Briefcase, Save, CheckCircle2,
  Settings, Bell, Globe2, Camera, ImagePlus, Trash2, X
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { Language } from '../context/LanguageContext';
import api from '../services/api';

const STATES = ['Andhra Pradesh', 'Telangana', 'Karnataka', 'Tamil Nadu', 'Maharashtra', 'Gujarat', 'Rajasthan', 'Punjab', 'Other'];
const CROPS_GROWN = ['Rice', 'Wheat', 'Maize', 'Cotton', 'Tomato', 'Sugarcane', 'Groundnut', 'Onion', 'Chilli', 'Soybean'];
const LAND_SIZES = ['Less than 1 acre', '1-5 acres', '5-10 acres', '10-25 acres', 'More than 25 acres'];

const PROFILE_STORAGE_KEY = 'agribot_profile_v1';
const PHOTO_STORAGE_KEY = 'agribot_profile_photo_v1';

interface ProfileState {
  name: string;
  phone: string;
  state: string;
  district: string;
  landSize: string;
  primaryCrops: string[];
  notifications: boolean;
}

function loadLocalProfile(fallbackName: string): ProfileState {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        name: p.name || fallbackName,
        phone: p.phone || '',
        state: p.state || 'Andhra Pradesh',
        district: p.district || '',
        landSize: p.landSize || '1-5 acres',
        primaryCrops: Array.isArray(p.primaryCrops) ? p.primaryCrops : [],
        notifications: p.notifications !== undefined ? Boolean(p.notifications) : true,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    name: fallbackName,
    phone: '',
    state: 'Andhra Pradesh',
    district: '',
    landSize: '1-5 acres',
    primaryCrops: [],
    notifications: true,
  };
}

function loadLocalPhoto(): string | null {
  try {
    return localStorage.getItem(PHOTO_STORAGE_KEY);
  } catch {
    return null;
  }
}

function compressImageToDataUrl(source: HTMLImageElement | HTMLVideoElement, maxSize = 320): string {
  const srcW = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcH = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  const side = Math.min(srcW, srcH);
  const sx = (srcW - side) / 2;
  const sy = (srcH - side) / 2;
  const outSize = Math.min(maxSize, side || maxSize);
  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(source, sx, sy, side, side, 0, 0, outSize, outSize);
  }
  return canvas.toDataURL('image/jpeg', 0.84);
}

export default function Profile() {
  const { language, setLanguage, t } = useLanguage();
  const pText = t.profile;
  const [profile, setProfile] = useState<ProfileState>(() =>
    loadLocalProfile(language === 'te' ? 'రైతు' : 'Farmer')
  );
  const [photo, setPhoto] = useState<string | null>(loadLocalPhoto);
  const [saved, setSaved] = useState(false);
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Load persisted profile from SQLite backend if no local edits exist yet
  useEffect(() => {
    let active = true;
    const hasLocal = Boolean(localStorage.getItem(PROFILE_STORAGE_KEY));
    if (hasLocal) return;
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

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  const persistPhoto = (dataUrl: string | null) => {
    setPhoto(dataUrl);
    try {
      if (dataUrl) {
        localStorage.setItem(PHOTO_STORAGE_KEY, dataUrl);
      } else {
        localStorage.removeItem(PHOTO_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  };

  const handleFilePicked = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const compressed = compressImageToDataUrl(img, 320);
        persistPhoto(compressed);
        setShowPhotoMenu(false);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
    setCameraError(null);
  };

  const openCamera = async () => {
    setShowPhotoMenu(false);
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      mobileCameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      // Fallback to native mobile camera picker if permission denied or no webcam API
      setCameraError(
        language === 'te'
          ? 'కెమెరా అందుబాటులో లేదు. గ్యాలరీ నుండి ఫోటోను ఎంచుకోండి.'
          : 'Camera unavailable or permission denied. Falling back to photo picker.'
      );
      mobileCameraInputRef.current?.click();
    }
  };

  const captureFromCamera = () => {
    if (!videoRef.current) return;
    const dataUrl = compressImageToDataUrl(videoRef.current, 320);
    persistPhoto(dataUrl);
    stopCamera();
  };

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
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ ...profile, language }));
      if (photo) localStorage.setItem(PHOTO_STORAGE_KEY, photo);
    } catch {
      // ignore storage quota errors
    }
    try {
      await api.put('/api/profile', { ...profile, language });
    } catch {
      // local save still succeeded
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-4 lg:p-8 max-w-3xl mx-auto space-y-6">
      {/* Hidden file inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          handleFilePicked(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={e => {
          handleFilePicked(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#14331e]">{pText.title}</h1>
        <p className="text-[#2f5b3d] text-sm mt-1">{pText.subtitle}</p>
      </div>

      {/* Profile Card with Interactive Avatar */}
      <div className="bg-gradient-to-br from-[#1f6036] to-[#174828] rounded-3xl p-6 text-white shadow-xl shadow-[#174828]/20">
        <div className="flex flex-wrap items-center gap-4">
          {/* Avatar placeholder / photo */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowPhotoMenu(v => !v)}
              className="group relative w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm border-2 border-white/35 overflow-hidden flex items-center justify-center shadow-lg hover:border-white/70 transition cursor-pointer"
              title={language === 'te' ? 'ప్రొఫైల్ ఫోటో మార్చండి' : 'Change profile photo'}
              aria-label="Change profile photo"
            >
              {photo ? (
                <img src={photo} alt={profile.name || 'Farmer'} className="w-full h-full object-cover" />
              ) : (
                <User className="w-9 h-9 text-emerald-50/90" />
              )}
              <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <Camera className="w-5 h-5 text-white" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowPhotoMenu(v => !v)}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#e6f9ed] text-[#174828] border-2 border-[#1f6036] shadow-md flex items-center justify-center hover:bg-white transition cursor-pointer"
              aria-label="Edit photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>

            {/* Photo action popover */}
            {showPhotoMenu && (
              <div className="absolute left-0 top-[90px] z-30 w-52 rounded-2xl border border-[#8ec6a3] bg-[#f1fcf5] p-1.5 shadow-xl text-[#14331e]">
                <button
                  type="button"
                  onClick={() => {
                    setShowPhotoMenu(false);
                    galleryInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[#d2f0de] transition text-left"
                >
                  <ImagePlus className="w-4 h-4 text-[#1d5932]" />
                  <span>{language === 'te' ? 'గ్యాలరీ నుండి ఎంచుకోండి' : 'Choose from Gallery'}</span>
                </button>
                <button
                  type="button"
                  onClick={openCamera}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[#d2f0de] transition text-left"
                >
                  <Camera className="w-4 h-4 text-[#1d5932]" />
                  <span>{language === 'te' ? 'కెమెరాతో ఫోటో తీయండి' : 'Take Photo with Camera'}</span>
                </button>
                {photo && (
                  <button
                    type="button"
                    onClick={() => {
                      persistPhoto(null);
                      setShowPhotoMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#9c2b23] hover:bg-[#fbe8e6] transition text-left"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{language === 'te' ? 'ఫోటో తొలగించండి' : 'Remove Photo'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold truncate">{profile.name || pText.farmerFallback}</h2>
            <p className="text-emerald-100 text-sm">{profile.state} {profile.district ? `• ${profile.district}` : ''}</p>
            {profile.landSize && <p className="text-emerald-200 text-xs mt-0.5">{profile.landSize} {pText.farmlandSuffix}</p>}
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-[11px] font-semibold text-white transition"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {language === 'te' ? 'గ్యాలరీ' : 'Gallery'}
              </button>
              <button
                type="button"
                onClick={openCamera}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-[11px] font-semibold text-white transition"
              >
                <Camera className="w-3.5 h-3.5" />
                {language === 'te' ? 'కెమెరా' : 'Camera'}
              </button>
            </div>
          </div>
        </div>
        {cameraError && (
          <p className="mt-3 text-xs text-amber-200 bg-black/20 rounded-xl px-3 py-2">{cameraError}</p>
        )}
        {profile.primaryCrops.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {profile.primaryCrops.map(crop => (
              <span key={crop} className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-medium">{crop}</span>
            ))}
          </div>
        )}
      </div>

      {/* Live Camera Capture Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl border border-[#8ec6a3] bg-[#edfbf2] p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#14331e] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#1d5932]" />
                {language === 'te' ? 'ఫోటో తీయండి' : 'Take Profile Photo'}
              </h3>
              <button
                type="button"
                onClick={stopCamera}
                className="p-1.5 rounded-lg text-[#2f5b3d] hover:bg-[#cdeed9]"
                aria-label="Close camera"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl bg-[#102b19] aspect-square">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={stopCamera}
                className="flex-1 py-2.5 rounded-xl border border-[#8ec6a3] bg-white text-xs font-semibold text-[#1d4c2c] hover:bg-[#dff5e7]"
              >
                {language === 'te' ? 'రద్దు చేయండి' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={captureFromCamera}
                className="flex-1 py-2.5 rounded-xl bg-[#1d5932] text-xs font-bold text-white hover:bg-[#164626] flex items-center justify-center gap-1.5"
              >
                <Camera className="w-4 h-4" />
                {language === 'te' ? 'ఫోటో క్యాప్చర్' : 'Capture Photo'}
              </button>
            </div>
          </div>
        </div>
      )}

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
