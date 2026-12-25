/**
 * QuickActionCard Component
 * 
 * Clickable card for dashboard quick actions.
 */

import { useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  Sprout,
  Bug,
  CloudSun,
  TrendingUp,
  BookOpen,
} from 'lucide-react';

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: string;
  path: string;
  gradient: string;
  shadowColor: string;
}

const iconMap: Record<string, React.ElementType> = {
  chat: MessageSquare,
  crop: Sprout,
  disease: Bug,
  weather: CloudSun,
  market: TrendingUp,
  info: BookOpen,
};

export default function QuickActionCard({
  title,
  description,
  icon,
  path,
  gradient,
  shadowColor,
}: QuickActionCardProps) {
  const navigate = useNavigate();
  const IconComponent = iconMap[icon] || BookOpen;

  return (
    <button
      onClick={() => navigate(path)}
      className={`group relative w-full p-5 rounded-2xl text-left transition-all duration-300 hover:scale-[1.03] hover:-translate-y-1 active:scale-[0.98] ${gradient} shadow-lg ${shadowColor}`}
    >
      {/* Decorative glow */}
      <div className="absolute inset-0 rounded-2xl bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
      
      <div className="relative">
        <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
          <IconComponent className="w-6 h-6 text-white" />
        </div>
        <h3 className="text-white font-semibold text-sm mb-1">{title}</h3>
        <p className="text-white/70 text-xs leading-relaxed">{description}</p>
      </div>
    </button>
  );
}
