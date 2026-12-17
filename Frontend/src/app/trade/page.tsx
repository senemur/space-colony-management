'use client';

import React, { useMemo, useState } from 'react';
import ResourceBar from '@/features/colony/components/ResourceBar';
import { useActiveColony } from '@/features/colony/context/ColonyContext';
import {
  useEarthMarket,
  useTradeWithEarth,
  useTransferResources,
  MarketPriceItem,
} from '@/features/colony/api/colonyApi';
import { useToast } from '@/shared/providers/ToastProvider';
import {
  ArrowLeftRight,
  Globe2,
  Send,
  TrendingUp,
  TrendingDown,
  Coins,
  Apple,
  Droplet,
  Pickaxe,
  Zap,
  Wind,
  Loader2,
  Rocket,
} from 'lucide-react';

const RESOURCE_META: Record<
  string,
  { label: string; unit: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  Food: { label: 'Besin', unit: 'kg', icon: Apple, color: 'text-emerald-400' },
  Water: { label: 'Su', unit: 'L', icon: Droplet, color: 'text-cyan-400' },
  Minerals: { label: 'Maden', unit: 't', icon: Pickaxe, color: 'text-orange-400' },
  Power: { label: 'Enerji', unit: 'kW', icon: Zap, color: 'text-yellow-400' },
  Oxygen: { label: 'Oksijen', unit: '%', icon: Wind, color: 'text-teal-400' },
  Credits: { label: 'Kredi', unit: '₺', icon: Coins, color: 'text-amber-300' },
};

export default function TradePage() {
  const { activeColonyId, activeColony, activeZone, allColonies } = useActiveColony();
  const { data: market, isLoading: marketLoading } = useEarthMarket(activeColonyId);
  const tradeMutation = useTradeWithEarth(activeColonyId);
  const transferMutation = useTransferResources(activeColonyId);
  const { success } = useToast();

  const [tab, setTab] = useState<'market' | 'transfer'>('market');
  const [quantities, setQuantities] = useState<Record<string, number>>({
    Food: 50,
    Water: 25,
    Minerals: 100,
    Power: 40,
    Oxygen: 10,
  });

  // Inter-colony transfer state
  const targetOptions = useMemo(
    () => (allColonies ?? []).filter((c) => c.id !== activeColonyId),
    [allColonies, activeColonyId]
  );
  const [targetColonyId, setTargetColonyId] = useState<number>(activeColonyId === 1 ? 2 : 1);
  const [transferResource, setTransferResource] = useState<'Food' | 'Water' | 'Minerals' | 'Power' | 'Credits'>('Minerals');
  const [transferAmount, setTransferAmount] = useState<number>(100);

  const effectiveTargetId = targetOptions.some((c) => c.id === targetColonyId)
    ? targetColonyId
    : targetOptions[0]?.id ?? (activeColonyId === 1 ? 2 : 1);

  const targetColony = targetOptions.find((c) => c.id === effectiveTargetId);

  const getColonyStock = (stats: typeof activeColony extends undefined ? never : NonNullable<typeof activeColony>['stats'] | undefined, key: string) => {
    if (!stats) return 0;
    switch (key) {
      case 'Food': return stats.food;
      case 'Water': return stats.water;
      case 'Minerals': return stats.minerals;
      case 'Power': return stats.power;
      case 'Oxygen': return stats.oxygen;
      case 'Credits': return stats.credits;
      default: return 0;
    }
  };

  const handleMarketTrade = async (item: MarketPriceItem, side: 'Buy' | 'Sell') => {
    const qty = Math.max(1, quantities[item.resourceType] || 25);
    try {
      const res = await tradeMutation.mutateAsync({
        side,
        resourceType: item.resourceType,
        quantity: qty,
      });
      success(side === 'Buy' ? 'Dünya İthalatı Tamamlandı' : 'Dünya İhracatı Tamamlandı', res.message);
    } catch {
      // Handled by global axios toast interceptor
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTargetId) return;
    try {
      const res = await transferMutation.mutateAsync({
        targetColonyId: effectiveTargetId,
        resourceType: transferResource,
        amount: transferAmount,
      });
      success('Kargo Mekiği Sevk Edildi!', res.message);
    } catch {
      // Handled by global axios toast interceptor
    }
  };

  const estimatedFee =
    transferResource === 'Credits' ? Math.max(50, Math.round(transferAmount * 0.03)) : 150;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 w-full space-y-6">
      <ResourceBar colonyId={activeColonyId} />

      {/* Header Banner */}
      <div className="bg-slate-900/70 p-5 rounded-2xl border border-slate-800 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-100">Ticaret, Kargo Borsası & Lojistik</h1>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold border"
                style={{
                  backgroundColor: `${activeZone.color}20`,
                  borderColor: activeZone.color,
                  color: activeZone.color,
                }}
              >
                {activeColony?.name ?? activeZone.name}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Dünya yörünge borsasında Sol bazlı dinamik fiyatlarla alım-satım yap veya Mars kolonileri arasında kargo sevk et.
            </p>
          </div>
        </div>

        {/* Credits Pill */}
        <div className="flex items-center gap-3 bg-slate-950/80 border border-amber-500/30 rounded-xl px-4 py-2.5">
          <Coins className="w-5 h-5 text-amber-400" />
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">Koloni Kasası</span>
            <strong className="text-base font-black text-amber-300">
              {(activeColony?.stats?.credits ?? market?.credits ?? 0).toLocaleString('tr-TR')} ₺
            </strong>
          </div>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="flex items-center gap-2 bg-slate-900/60 p-1.5 rounded-2xl border border-slate-800 w-fit">
        <button
          onClick={() => setTab('market')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            tab === 'market'
              ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40 shadow-md'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe2 className="w-4 h-4" />
          <span>Dünya Kargo Borsası (Sol {market?.sol ?? activeColony?.stats?.sol ?? 1})</span>
        </button>
        <button
          onClick={() => setTab('transfer')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            tab === 'transfer'
              ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 shadow-md'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Rocket className="w-4 h-4" />
          <span>Koloniler Arası Kargo Transferi</span>
        </button>
      </div>

      {/* TAB 1: EARTH CARGO MARKET */}
      {tab === 'market' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {marketLoading || !market ? (
            <div className="col-span-full p-10 text-center text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800 animate-pulse">
              Dünya yörünge borsa fiyatları senkronize ediliyor...
            </div>
          ) : (
            market.prices.map((item) => {
              const meta = RESOURCE_META[item.resourceType] || RESOURCE_META.Minerals;
              const Icon = meta.icon;
              const stock = getColonyStock(activeColony?.stats, item.resourceType);
              const qty = quantities[item.resourceType] ?? 50;
              const buyTotal = Math.round(qty * item.buyPrice);
              const sellTotal = Math.round(qty * item.sellPrice);
              const isUp = item.trendPercent >= 0;

              return (
                <div
                  key={item.resourceType}
                  className="bg-slate-900/80 backdrop-blur-md border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xl"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center ${meta.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-100">{item.label}</h3>
                        <span className="text-[11px] text-slate-400">
                          Stok: <b className="text-slate-200">{stock.toLocaleString('tr-TR')} {item.unit}</b>
                        </span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isUp
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {isUp ? '+' : ''}{item.trendPercent}%
                    </span>
                  </div>

                  {/* Prices */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                      <span className="block text-[10px] text-slate-400">Alış Fiyatı</span>
                      <strong className="text-rose-300 font-bold">{item.buyPrice} ₺ / {item.unit}</strong>
                    </div>
                    <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                      <span className="block text-[10px] text-slate-400">Satış Fiyatı</span>
                      <strong className="text-emerald-300 font-bold">{item.sellPrice} ₺ / {item.unit}</strong>
                    </div>
                  </div>

                  {/* Quantity selector */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-semibold">Miktar ({item.unit})</span>
                      <div className="flex gap-1">
                        {[25, 50, 100, 250].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setQuantities((q) => ({ ...q, [item.resourceType]: preset }))}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors ${
                              qty === preset
                                ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={qty}
                      onChange={(e) =>
                        setQuantities((q) => ({ ...q, [item.resourceType]: Math.max(1, Number(e.target.value) || 1) }))
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* Buy / Sell Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      disabled={tradeMutation.isPending}
                      onClick={() => handleMarketTrade(item, 'Buy')}
                      className="flex flex-col items-center justify-center py-2 px-3 rounded-xl text-xs font-bold bg-sky-950/70 hover:bg-sky-900 border border-sky-600/50 text-sky-200 transition-colors disabled:opacity-50"
                    >
                      <span>Satın Al</span>
                      <span className="text-[10px] text-sky-300/80 font-normal">-{buyTotal.toLocaleString('tr-TR')} ₺</span>
                    </button>
                    <button
                      disabled={tradeMutation.isPending || stock < qty}
                      onClick={() => handleMarketTrade(item, 'Sell')}
                      className="flex flex-col items-center justify-center py-2 px-3 rounded-xl text-xs font-bold bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-600/50 text-emerald-200 transition-colors disabled:opacity-40"
                    >
                      <span>Sat</span>
                      <span className="text-[10px] text-emerald-300/80 font-normal">+{sellTotal.toLocaleString('tr-TR')} ₺</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: INTER-COLONY TRANSFER */}
      {tab === 'transfer' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleTransfer}
            className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl"
          >
            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Send className="w-4 h-4 text-rose-400" /> Mars İçi Kargo Mekiği Gönder
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeColony?.name ?? activeZone.name} stoğundan diğer Mars üslerine acil kaynak ikmali yapın.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Hedef Koloni</label>
                <select
                  value={effectiveTargetId}
                  onChange={(e) => setTargetColonyId(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-rose-500"
                >
                  {targetOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.location})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Gönderilecek Kaynak</label>
                <select
                  value={transferResource}
                  onChange={(e) => setTransferResource(e.target.value as typeof transferResource)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-rose-500"
                >
                  <option value="Minerals">Maden (t)</option>
                  <option value="Food">Besin (kg)</option>
                  <option value="Water">Su (L)</option>
                  <option value="Power">Enerji Hücresi (kW)</option>
                  <option value="Credits">Kredi (₺)</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label className="font-semibold text-slate-300">
                  Miktar ({RESOURCE_META[transferResource].unit})
                </label>
                <span className="text-slate-400">
                  Mevcut Stok:{' '}
                  <b className="text-slate-100">
                    {getColonyStock(activeColony?.stats, transferResource).toLocaleString('tr-TR')}{' '}
                    {RESOURCE_META[transferResource].unit}
                  </b>
                </span>
              </div>
              <input
                type="number"
                min={1}
                max={50000}
                value={transferAmount}
                onChange={(e) => setTransferAmount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-rose-500"
              />
              <div className="flex gap-2 mt-2">
                {[25, 50, 100, 250, 500].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setTransferAmount(v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                      transferAmount === v
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Kargo Mekiği Yakıt & Lojistik Ücreti</span>
              <strong className="text-amber-300 font-bold">-{estimatedFee.toLocaleString('tr-TR')} ₺</strong>
            </div>

            <button
              type="submit"
              disabled={transferMutation.isPending || !targetColony}
              className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 transition-all shadow-lg shadow-rose-950/40 disabled:opacity-50"
            >
              {transferMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Rocket className="w-4 h-4" />
              )}
              <span>
                {transferMutation.isPending
                  ? 'Kargo Mekiği Fırlatılıyor...'
                  : `${targetColony?.name ?? 'Hedef Koloni'} Üssüne Sevk Et`}
              </span>
            </button>
          </form>

          {/* Target Colony Live Preview Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="border-b border-slate-800 pb-3">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Hedef Üs Envanteri</span>
              <h3 className="text-base font-bold text-slate-100 mt-0.5">{targetColony?.name ?? 'Seçiniz'}</h3>
              <p className="text-xs text-slate-400">{targetColony?.location} · Sol {targetColony?.stats?.sol ?? 1}</p>
            </div>

            {targetColony?.stats && (
              <div className="space-y-2.5 text-xs">
                {(['Food', 'Water', 'Minerals', 'Power', 'Credits'] as const).map((k) => {
                  const meta = RESOURCE_META[k];
                  const Icon = meta.icon;
                  const val = getColonyStock(targetColony.stats, k);
                  return (
                    <div
                      key={k}
                      className={`flex items-center justify-between p-2.5 rounded-xl border ${
                        transferResource === k
                          ? 'bg-rose-500/10 border-rose-500/40'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-slate-300 font-medium">
                        <Icon className={`w-4 h-4 ${meta.color}`} />
                        {meta.label}
                      </span>
                      <strong className="text-slate-100 font-bold">
                        {val.toLocaleString('tr-TR')} {meta.unit}
                      </strong>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
