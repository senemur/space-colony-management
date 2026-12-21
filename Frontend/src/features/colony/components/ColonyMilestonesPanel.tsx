'use client';

import React from 'react';
import { Trophy, CheckCircle2, Gift, Lock, Loader2 } from 'lucide-react';
import { ColonyAnalyticsResponse, useClaimMilestone } from '../api/colonyApi';
import { useToast } from '@/shared/providers/ToastProvider';

export default function ColonyMilestonesPanel({
  colonyId,
  analytics,
}: {
  colonyId: number;
  analytics: ColonyAnalyticsResponse;
}) {
  const claimMutation = useClaimMilestone(colonyId);
  const { success } = useToast();

  const total = analytics.totalMilestonesCount || 1;
  const completed = analytics.completedMilestonesCount || 0;
  const overallPct = Math.round((completed / total) * 100);

  const handleClaim = async (code: string) => {
    try {
      const res = await claimMutation.mutateAsync(code);
      success('Başarım Ödülü Alındı!', res.message);
    } catch {
      // Handled by global axios interceptor
    }
  };

  return (
    <section className="bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
      {/* Header & Overall Campaign Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Koloni Görev Zinciri & Başarımlar
            </h2>
            <p className="text-[11px] text-slate-400">
              Hedefleri tamamla ve koloni kasası için ekstra kredi ödüllerini topla.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 min-w-[200px]">
          <div className="flex-1">
            <div className="flex justify-between text-[11px] font-bold mb-1">
              <span className="text-amber-300">
                {completed} / {total} Tamamlandı
              </span>
              <span className="text-slate-400">%{overallPct}</span>
            </div>
            <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Milestones Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {analytics.milestones.map((m) => {
          const canClaim = m.isCompleted && !m.isClaimed;
          return (
            <div
              key={m.code}
              className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-2.5 transition-all ${
                canClaim
                  ? 'bg-amber-950/35 border-amber-500/50 shadow-lg shadow-amber-950/30'
                  : m.isClaimed
                    ? 'bg-emerald-950/25 border-emerald-500/30'
                    : 'bg-slate-950/60 border-slate-800/90'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-100 leading-tight">{m.title}</h3>
                  {m.isClaimed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : m.isCompleted ? (
                    <Gift className="w-4 h-4 text-amber-400 animate-bounce shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{m.description}</p>
              </div>

              <div className="space-y-2 pt-1">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-400 font-semibold mb-1">
                    <span>
                      {m.currentValue.toLocaleString('tr-TR')} / {m.targetValue.toLocaleString('tr-TR')}
                    </span>
                    <span>%{m.progressPercent}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        m.isCompleted ? 'bg-emerald-400' : 'bg-sky-400'
                      }`}
                      style={{ width: `${m.progressPercent}%` }}
                    />
                  </div>
                </div>

                {canClaim ? (
                  <button
                    disabled={claimMutation.isPending}
                    onClick={() => handleClaim(m.code)}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-[11px] font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors disabled:opacity-50"
                  >
                    {claimMutation.isPending ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Gift className="w-3 h-3" />
                    )}
                    <span>Ödülü Al (+{m.rewardCredits.toLocaleString('tr-TR')} ₺)</span>
                  </button>
                ) : m.isClaimed ? (
                  <div className="text-center py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-[10px] font-bold">
                    Ödül Alındı (+{m.rewardCredits.toLocaleString('tr-TR')} ₺)
                  </div>
                ) : (
                  <div className="text-center py-1 rounded-lg bg-slate-900/90 text-slate-400 text-[10px] font-semibold">
                    Ödül: +{m.rewardCredits.toLocaleString('tr-TR')} ₺
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
