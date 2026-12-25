/**
 * Placeholder page for features coming in future phases.
 * Reusable component that shows phase information.
 */

import { ArrowLeft, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ComingSoonPageProps {
  title: string;
  description: string;
  phase: string;
  icon: string;
  features: string[];
}

export default function ComingSoonPage({ title, description, phase, icon, features }: ComingSoonPageProps) {
  const navigate = useNavigate();

  return (
    <div className="flex items-center justify-center min-h-full p-4">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center mx-auto mb-6 shadow-lg">
          <span className="text-4xl">{icon}</span>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">{title}</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6">{description}</p>

        {/* Phase badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 text-sm font-medium mb-8">
          <Clock className="w-4 h-4" />
          <span>Coming in {phase}</span>
        </div>

        {/* Features list */}
        <div className="crystal-card rounded-2xl border p-5 text-left mb-6">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Planned Features:</h3>
          <ul className="space-y-2">
            {features.map((feature, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                <span className="text-emerald-500 mt-0.5">✦</span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Back button */}
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium transition-colors shadow-lg shadow-emerald-500/25"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
