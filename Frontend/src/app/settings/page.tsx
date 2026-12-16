'use client';

import React, { useEffect, useState } from 'react';
import ResourceBar from '@/features/colony/components/ResourceBar';
import { Settings, Save, Sliders, Volume2, VolumeX, Monitor, Loader2 } from 'lucide-react';
import { useActiveColony } from '@/features/colony/context/ColonyContext';
import { useUpdateColonySettings } from '@/features/colony/api/colonyApi';
import { loadVisualAudioSettings, saveVisualAudioSettings } from '@/features/game-3d/engine/soundEngine';
import { useToast } from '@/shared/providers/ToastProvider';

export default function SettingsPage() {
  const { activeColonyId, activeColony } = useActiveColony();
  const updateSettingsMutation = useUpdateColonySettings(activeColonyId);
  const { success } = useToast();

  const [colonyName, setColonyName] = useState(activeColony?.name ?? 'Ares Prime');
  const [commanderName, setCommanderName] = useState(activeColony?.commander ?? 'John Ares');
  const [description, setDescription] = useState(activeColony?.description ?? '');

  const [audioVolume, setAudioVolume] = useState(75);
  const [audioMuted, setAudioMuted] = useState(false);
  const [graphicsQuality, setGraphicsQuality] = useState<'low' | 'medium' | 'high'>('medium');
  const [saved, setSaved] = useState(false);

  // Sync colony fields when active colony changes
  useEffect(() => {
    if (activeColony) {
      setColonyName(activeColony.name || 'Ares Prime');
      setCommanderName(activeColony.commander || 'John Ares');
      setDescription(activeColony.description || '');
    }
  }, [activeColony]);

  // Load persisted audio & 3D graphics settings
  useEffect(() => {
    const prefs = loadVisualAudioSettings();
    setAudioVolume(prefs.volume);
    setAudioMuted(prefs.muted);
    setGraphicsQuality(prefs.graphicsQuality);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Save 3D Audio & Graphics preferences immediately (notifies live 3D engine)
    saveVisualAudioSettings({
      volume: audioVolume,
      muted: audioMuted,
      graphicsQuality,
    });

    // 2. Persist Colony identity to Backend
    try {
      await updateSettingsMutation.mutateAsync({
        name: colonyName.trim(),
        commander: commanderName.trim(),
        description: description.trim(),
      });
      setSaved(true);
      success('Ayarlar Kaydedildi', `${colonyName} tanımları ve 3D ses/grafik tercihleri güncellendi.`);
      setTimeout(() => setSaved(false), 3500);
    } catch {
      // Axios global interceptor already displays the backend validation/error toast
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 w-full space-y-6">
      <ResourceBar />

      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 backdrop-blur-md flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-100">Koloni ve 3D Görsel/Ses Ayarları</h1>
          <p className="text-xs text-slate-400">
            Koloni tanımları backend veritabanına kaydedilir; ses ve grafik tercihleri 3D Mars motoruna anında yansır.
          </p>
        </div>
      </div>

      <div className="max-w-2xl bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        {saved && (
          <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 p-3 rounded-xl text-xs font-semibold">
            Koloni ve 3D motor ayarları başarıyla kaydedildi!
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Backend Colony Identity */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-rose-400" /> Koloni Tanımları (Backend Senkronize)
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Koloni Adı</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={colonyName}
                onChange={(e) => setColonyName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Komutan Adı</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={commanderName}
                onChange={(e) => setCommanderName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Koloni Açıklaması</label>
              <input
                type="text"
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          {/* 3D Web Audio Settings */}
          <div className="space-y-4 pt-2">
            <h2 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2 flex items-center gap-2">
              {audioMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-sky-400" />
              )}
              3D Ses Tasarımı & Atmosfer (Web Audio)
            </h2>

            <div className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-xl p-3">
              <div>
                <div className="text-xs font-bold text-slate-200">Mars Ambiyansı & Efekt Sesleri</div>
                <div className="text-[11px] text-slate-400">Rüzgar, hava kilidi, Rover motoru ve roket fırlatma sesleri</div>
              </div>
              <button
                type="button"
                onClick={() => setAudioMuted(!audioMuted)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  audioMuted
                    ? 'bg-rose-950/80 border-rose-700/60 text-rose-300'
                    : 'bg-emerald-950/80 border-emerald-700/60 text-emerald-300'
                }`}
              >
                {audioMuted ? 'Sessiz' : 'Aktif'}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Ana Ses Seviyesi</span>
                <span className="font-bold text-rose-400">{audioMuted ? '0%' : `${audioVolume}%`}</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                disabled={audioMuted}
                value={audioVolume}
                onChange={(e) => setAudioVolume(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer disabled:opacity-40"
              />
            </div>
          </div>

          {/* 3D Graphics Quality */}
          <div className="space-y-3 pt-2">
            <h2 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2 flex items-center gap-2">
              <Monitor className="w-4 h-4 text-amber-400" /> 3D Motor Grafik Kalitesi
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {([
                { key: 'low', label: 'Düşük', desc: 'Maksimum FPS · gölgesiz' },
                { key: 'medium', label: 'Orta (Önerilen)', desc: 'Dengeli gölge & doku' },
                { key: 'high', label: 'Yüksek', desc: 'Antialias · yüksek DPI' },
              ] as const).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setGraphicsQuality(opt.key)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    graphicsQuality === opt.key
                      ? 'bg-rose-500/15 border-rose-500/60 text-rose-200 shadow-md'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div className="text-[10px] opacity-75 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={updateSettingsMutation.isPending}
            className="flex items-center gap-2 py-2.5 px-5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-colors shadow-lg shadow-rose-950/40 disabled:opacity-50"
          >
            {updateSettingsMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{updateSettingsMutation.isPending ? 'Kaydediliyor...' : 'Ayarları Kaydet'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
