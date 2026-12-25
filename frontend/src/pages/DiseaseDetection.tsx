/**
 * Disease Detection Page — Upload leaf image for AI disease identification.
 */

import { useState, useCallback } from 'react';
import { Bug, Upload, X, Loader2, AlertTriangle, CheckCircle2, Camera, FileImage, Info } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface DiseaseResult {
  disease: string;
  crop: string;
  confidence: number;
  severity: string;
  symptoms: string[];
  causes: string;
  management: string[];
  prevention: string[];
  color: string;
}

interface AnalysisResponse {
  filename: string;
  file_size_kb: number;
  analysis: DiseaseResult;
  model_version: string;
  note: string;
  disclaimer: string;
}

const SEVERITY_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  High: { color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/30', label: 'High Severity' },
  Moderate: { color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/30', label: 'Moderate Severity' },
  Low: { color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/30', label: 'Low Severity' },
};

export default function DiseaseDetection() {
  const { t } = useLanguage();
  const d = t.disease;
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG, JPEG)');
      return;
    }
    setSelectedFile(file);
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileChange(file);
  }, []);

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      const res = await api.post('/api/disease/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Analysis failed. Please try again with a clearer image.');
    } finally {
      setLoading(false);
    }
  };

  const sevConfig = result ? SEVERITY_CONFIG[result.analysis.severity] || SEVERITY_CONFIG.Moderate : null;

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#14331e]">{d.title}</h1>
        <p className="text-[#2f5b3d] text-sm mt-1">
          {d.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="space-y-4">
          {/* Drop Zone */}
          <div
            onDrop={handleDrop}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                : preview
                ? 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-900/10'
                : 'border-gray-300 dark:border-gray-600 hover:border-emerald-400 hover:bg-emerald-50/30 dark:hover:bg-emerald-900/10'
            }`}
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <input
              id="file-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => e.target.files?.[0] && handleFileChange(e.target.files[0])}
            />

            {preview ? (
              <div className="relative">
                <img src={preview} alt="Preview" className="w-full max-h-64 object-contain rounded-xl mx-auto" />
                <button
                  onClick={e => { e.stopPropagation(); setSelectedFile(null); setPreview(null); setResult(null); }}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-red-500 text-white hover:bg-red-600 shadow-lg"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 flex items-center justify-center mx-auto mb-4">
                  <FileImage className="w-8 h-8 text-amber-500" />
                </div>
                <p className="text-[#183b24] font-semibold mb-1">{d.dropHere}</p>
                <p className="text-[#355e41] text-sm">{d.orClick}</p>
                <p className="text-[#4a7357] text-xs mt-2">{d.formats}</p>
              </>
            )}
          </div>

          {/* File info */}
          {selectedFile && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#daf4e4]/80 border border-[#b2dec2]">
              <Camera className="w-5 h-5 text-emerald-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{selectedFile.name}</p>
                <p className="text-xs text-gray-400">{(selectedFile.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>
          )}

          {/* Analyze Button */}
          <button
            onClick={handleAnalyze}
            disabled={!selectedFile || loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold text-sm hover:from-amber-600 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />{d.analyzing}</> : <><Bug className="w-4 h-4" />{d.detectBtn}</>}
          </button>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30">
              <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Tips */}
          <div className="crystal-card rounded-2xl border p-5">
            <h3 className="text-sm font-semibold text-[#183b24] mb-3">{d.tipsTitle}</h3>
            <ul className="space-y-2 text-sm text-[#2f5b3d]">
              {d.tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Results Section */}
        <div>
          {!result && !loading && (
            <div className="crystal-card flex flex-col items-center justify-center h-full min-h-[400px] rounded-2xl border p-8 text-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 flex items-center justify-center mb-4">
                <Bug className="w-10 h-10 text-amber-500" />
              </div>
              <h2 className="text-xl font-bold text-[#183b24] mb-2">{d.resultsTitle}</h2>
              <p className="text-[#355e41] text-sm max-w-xs">{d.resultsDesc}</p>
            </div>
          )}

          {loading && (
            <div className="crystal-card flex items-center justify-center h-full min-h-[400px] rounded-2xl border">
              <div className="text-center">
                <Loader2 className="w-10 h-10 text-amber-500 mx-auto mb-3 animate-spin" />
                <p className="text-[#183b24] font-medium">{d.loadingTitle}</p>
                <p className="text-[#355e41] text-xs mt-1">{d.loadingSub}</p>
              </div>
            </div>
          )}

          {result && sevConfig && (
            <div className="space-y-4">
              {/* Disease Card */}
              <div className={`rounded-2xl border p-5 shadow-sm ${sevConfig.bg}`}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">{result.analysis.disease}</h2>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Crop: <strong>{result.analysis.crop}</strong></p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                      {Math.round(result.analysis.confidence * 100)}%
                    </div>
                    <div className="text-xs text-gray-500">confidence</div>
                    <span className={`text-xs font-bold ${sevConfig.color}`}>{result.analysis.severity} Severity</span>
                  </div>
                </div>

                {/* Confidence bar */}
                <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700 mb-4 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400"
                    style={{ width: `${result.analysis.confidence * 100}%` }} />
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  <strong>Cause:</strong> {result.analysis.causes}
                </p>
              </div>

              {/* Symptoms */}
              <div className="crystal-card rounded-2xl border p-5">
                <h3 className="font-semibold text-[#14331e] mb-3">{d.symptoms}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.analysis.symptoms.map((s, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <span className="text-amber-500 font-bold mt-0.5">•</span>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Management */}
              <div className="crystal-card rounded-2xl border p-5">
                <h3 className="font-semibold text-[#14331e] mb-3">{d.treatment}</h3>
                <div className="space-y-2">
                  {result.analysis.management.map((m, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-xs font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                      <span>{m}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Prevention */}
              <div className="crystal-card rounded-2xl border p-5">
                <h3 className="font-semibold text-[#14331e] mb-3">{d.prevention}</h3>
                <div className="space-y-2">
                  {result.analysis.prevention.map((p, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Disclaimer */}
              <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30">
                <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-700 dark:text-blue-400">{result.disclaimer}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
