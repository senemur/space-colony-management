'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard,
  Rocket, 
  Users, 
  Building2, 
  Compass, 
  FlaskConical, 
  ScrollText, 
  Settings, 
  LogIn,
  ChevronDown,
  Check,
  ArrowLeftRight,
  Pause,
  Play,
  FastForward,
  StepForward,
  Radio,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { useActiveColony } from '@/features/colony/context/ColonyContext';
import { useRealtime } from '@/shared/realtime/RealtimeContext';

const navItems = [
  { href: '/', label: 'Panel', icon: LayoutDashboard },
  { href: '/colony', label: '3D Üs', icon: Rocket },
  { href: '/colonists', label: 'Mürettebat', icon: Users },
  { href: '/buildings', label: 'Binalar', icon: Building2 },
  { href: '/trade', label: 'Ticaret', icon: ArrowLeftRight },
  { href: '/exploration', label: 'Keşif', icon: Compass },
  { href: '/research', label: 'Araştırma', icon: FlaskConical },
  { href: '/events', label: 'Olaylar', icon: ScrollText },
  { href: '/settings', label: 'Ayarlar', icon: Settings },
];

export default function Navbar() {
  const pathname = usePathname();
  const {
    activeColonyId,
    setActiveColonyId,
    activeColony,
    activeZone,
    allZones,
    allColonies,
    simSpeed,
    setSimSpeed,
    advanceSolNow,
    isAdvancingSol,
  } = useActiveColony();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [realtimeOpen, setRealtimeOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const realtimeRef = useRef<HTMLDivElement>(null);
  const {
    status: realtimeStatus,
    activeGroup,
    recentEvents,
    unreadCount,
    markAllRead,
    clearEvents,
    reconnectNow,
  } = useRealtime();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (realtimeRef.current && !realtimeRef.current.contains(e.target as Node)) {
        setRealtimeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (pathname === '/colony') return null;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-slate-950/85 backdrop-blur-md border-b border-rose-900/40 text-slate-100 px-4 py-2 shadow-lg shadow-rose-950/20">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        {/* Brand Logo & Active Colony Selector */}
        <div className="flex items-center gap-3 shrink-0">
          <Link href="/" className="flex items-center gap-2 font-bold text-base tracking-wider text-rose-400 hover:text-rose-300 transition-colors">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-rose-700 to-amber-500 flex items-center justify-center shadow-md shadow-rose-600/30">
              <Rocket className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="hidden xl:inline font-black">MARS COLONY</span>
          </Link>

          {/* Colony Dropdown Selector */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-rose-500/50 transition-all text-slate-200 shadow-inner"
              title="Aktif Koloniyi Değiştir"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeZone.color || '#e2703a' }}
              />
              <span className="truncate max-w-[110px] sm:max-w-[140px]">{activeZone.name}</span>
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 top-full mt-1.5 w-60 bg-slate-900/95 backdrop-blur-md border border-slate-800 rounded-2xl p-1.5 shadow-2xl z-50 animate-in fade-in slide-in-from-top-1">
                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 mb-1">
                  Aktif Koloni Seçimi
                </div>
                {allZones.map((zone) => {
                  const colonyData = allColonies?.find((c) => c.id === zone.id);
                  const isSelected = zone.id === activeColonyId;
                  return (
                    <button
                      key={zone.id}
                      onClick={() => {
                        setActiveColonyId(zone.id);
                        setDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors ${
                        isSelected
                          ? 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: zone.color }}
                        />
                        <div className="flex flex-col text-left">
                          <span>{zone.name}</span>
                          <span className="text-[10px] text-slate-400">{zone.location}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {colonyData?.stats && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            {colonyData.stats.population}/{colonyData.stats.maxPopulation}
                          </span>
                        )}
                        {isSelected && <Check className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex items-center gap-1 overflow-x-auto py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-rose-600/25 text-rose-300 border border-rose-500/40 shadow-sm shadow-rose-500/10'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-rose-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Simulation Clock (Pause / 1x / 2x / +1 Sol) & Auth */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-1 bg-slate-900/90 border border-slate-700/80 rounded-xl px-2 py-1"
            title="Otomatik Sol Zaman Akışı"
          >
            <span className="text-[11px] font-black text-amber-300 px-1.5 tabular-nums">
              Sol {activeColony?.stats?.sol ?? 1}
            </span>
            <button
              onClick={() => setSimSpeed('paused')}
              className={`p-1 rounded-lg transition-colors ${
                simSpeed === 'paused'
                  ? 'bg-rose-500/25 text-rose-300'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Zamanı Duraklat"
            >
              <Pause className="w-3 h-3" />
            </button>
            <button
              onClick={() => setSimSpeed('1x')}
              className={`p-1 rounded-lg transition-colors ${
                simSpeed === '1x'
                  ? 'bg-emerald-500/25 text-emerald-300'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Normal Akış (1x — 15 sn / Sol)"
            >
              <Play className="w-3 h-3" />
            </button>
            <button
              onClick={() => setSimSpeed('2x')}
              className={`p-1 rounded-lg transition-colors ${
                simSpeed === '2x'
                  ? 'bg-amber-500/25 text-amber-300'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Hızlı Akış (2x — 7 sn / Sol)"
            >
              <FastForward className="w-3 h-3" />
            </button>
            <button
              onClick={advanceSolNow}
              disabled={isAdvancingSol}
              className="p-1 rounded-lg text-sky-400 hover:bg-sky-500/20 hover:text-sky-200 transition-colors disabled:opacity-40"
              title="Manuel +1 Sol İlerlet"
            >
              <StepForward className={`w-3 h-3 ${isAdvancingSol ? 'animate-pulse' : ''}`} />
            </button>
          </div>

          {/* SignalR Live Sync Status Pill & Event Feed */}
          <div className="relative" ref={realtimeRef}>
            <button
              onClick={() => {
                const next = !realtimeOpen;
                setRealtimeOpen(next);
                if (next) markAllRead();
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                realtimeStatus === 'connected'
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/50'
                  : realtimeStatus === 'disconnected'
                    ? 'bg-rose-950/60 border-rose-500/40 text-rose-300 hover:bg-rose-900/60'
                    : 'bg-amber-950/50 border-amber-500/40 text-amber-300 hover:bg-amber-900/50'
              }`}
              title={`SignalR Canlı Senkronizasyon (${activeGroup})`}
            >
              {realtimeStatus === 'disconnected' ? (
                <WifiOff className="w-3 h-3" />
              ) : (
                <span className="relative flex h-2 w-2">
                  {realtimeStatus === 'connected' && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      realtimeStatus === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                </span>
              )}
              <span className="hidden xl:inline">
                {realtimeStatus === 'connected'
                  ? 'Canlı'
                  : realtimeStatus === 'disconnected'
                    ? 'Çevrimdışı'
                    : 'Bağlanıyor'}
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-slate-950 font-black">
                  {unreadCount}
                </span>
              )}
            </button>

            {realtimeOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-80 bg-slate-900/95 backdrop-blur-md border border-slate-800 rounded-2xl p-3 shadow-2xl z-50">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs font-bold text-slate-100">Canlı SignalR Akışı</span>
                    <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                      {activeGroup}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {realtimeStatus === 'disconnected' && (
                      <button
                        onClick={reconnectNow}
                        className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 flex items-center gap-1"
                        title="Yeniden Bağlan"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Bağlan
                      </button>
                    )}
                    {recentEvents.length > 0 && (
                      <button
                        onClick={clearEvents}
                        className="text-[10px] text-slate-400 hover:text-slate-200"
                      >
                        Temizle
                      </button>
                    )}
                  </div>
                </div>

                {recentEvents.length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-4 text-center">
                    Henüz canlı push olayı alınmadı. Sol ilerletme, ticaret, transfer veya krizler burada anında görünür.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                    {recentEvents.map((ev, idx) => (
                      <div
                        key={`${ev.timestampUtc}-${idx}`}
                        className="p-2 rounded-xl bg-slate-950/80 border border-slate-800/80 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span
                            className={`font-bold truncate ${
                              ev.severity === 'error'
                                ? 'text-rose-400'
                                : ev.severity === 'warning'
                                  ? 'text-amber-300'
                                  : ev.severity === 'success'
                                    ? 'text-emerald-300'
                                    : 'text-sky-300'
                            }`}
                          >
                            {ev.title}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 shrink-0">
                            {new Date(ev.timestampUtc).toLocaleTimeString('tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-slate-300 leading-snug">{ev.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <Link
            href="/login"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-300 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-700/50 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Giriş</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
