'use client';

import React, { useState } from 'react';
import {
  TrendingUp,
  Zap,
  Droplet,
  Apple,
  Wind,
  Pickaxe,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { ColonyAnalyticsResponse, SolTrendPoint } from '../api/colonyApi';

type MetricKey = 'food' | 'water' | 'power' | 'oxygen' | 'minerals';

const METRICS: {
  key: MetricKey;
  label: string;
  unit: string;
  stroke: string;
  fill: string;
  badgeBg: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'food', label: 'Besin', unit: 'kg', stroke: '#34d399', fill: 'rgba(52, 211, 153, 0.18)', badgeBg: 'text-emerald-400', icon: Apple },
  { key: 'water', label: 'Su', unit: 'L', stroke: '#22d3ee', fill: 'rgba(34, 211, 238, 0.18)', badgeBg: 'text-cyan-400', icon: Droplet },
  { key: 'power', label: 'Enerji', unit: 'kW', stroke: '#facc15', fill: 'rgba(250, 204, 21, 0.18)', badgeBg: 'text-yellow-400', icon: Zap },
  { key: 'oxygen', label: 'Oksijen', unit: '%', stroke: '#2dd4bf', fill: 'rgba(45, 212, 191, 0.18)', badgeBg: 'text-teal-400', icon: Wind },
  { key: 'minerals', label: 'Maden', unit: 't', stroke: '#fb923c', fill: 'rgba(251, 146, 60, 0.18)', badgeBg: 'text-orange-400', icon: Pickaxe },
];

export default function ResourceTrendsChart({ analytics }: { analytics: ColonyAnalyticsResponse }) {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('food');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const trends: SolTrendPoint[] = analytics.trends || [];
  const activeMeta = METRICS.find((m) => m.key === selectedMetric) ?? METRICS[0];

  const values = trends.map((pt) => Number(pt[selectedMetric] ?? 0));
  const minVal = Math.min(...values, 0);
  const maxVal = Math.max(...values, 10);
  const range = Math.max(1, maxVal - minVal);

  const W = 680;
  const H = 210;
  const PAD_L = 44;
  const PAD_R = 18;
  const PAD_T = 18;
  const PAD_B = 28;
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const points = trends.map((pt, idx) => {
    const x = PAD_L + (trends.length > 1 ? (idx / (trends.length - 1)) * innerW : innerW / 2);
    const val = Number(pt[selectedMetric] ?? 0);
    const y = PAD_T + innerH - ((val - minVal) / range) * innerH;
    return { x, y, val, sol: pt.sol };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(PAD_T + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PAD_T + innerH).toFixed(1)} Z`
      : '';

  const net = analytics.netBalance;
  const netCards = [
    { label: 'Enerji / sol', val: net.powerNet, unit: 'kW', icon: Zap, color: 'text-yellow-400' },
    { label: 'Su / sol', val: net.waterNet, unit: 'L', icon: Droplet, color: 'text-cyan-400' },
    { label: 'Besin / sol', val: net.foodNet, unit: 'kg', icon: Apple, color: 'text-emerald-400' },
    { label: 'Oksijen / sol', val: net.oxygenNet, unit: '%', icon: Wind, color: 'text-teal-400' },
    { label: 'Maden / sol', val: net.mineralsNet, unit: 't', icon: Pickaxe, color: 'text-orange-400' },
  ];

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <section className="bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl p-5 space-y-5 shadow-xl">
      {/* Header & Metric Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Son 10 Sol Kaynak Analitiği & Net Üretim Dengesi
            </h2>
            <p className="text-[11px] text-slate-400">
              {analytics.colonyName} · Güncel Sol {analytics.currentSol} · Şebeke {net.powerProduction} kW / -{net.powerConsumption} kW
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {METRICS.map((m) => {
            const Icon = m.icon;
            const isSelected = m.key === selectedMetric;
            return (
              <button
                key={m.key}
                onClick={() => setSelectedMetric(m.key)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                  isSelected
                    ? 'bg-slate-800 border-slate-600 text-white shadow-sm'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${m.badgeBg}`} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Net Per-Sol Balance Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {netCards.map((c) => {
          const Icon = c.icon;
          const positive = c.val >= 0;
          return (
            <div
              key={c.label}
              className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3 flex flex-col justify-between gap-1"
            >
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Icon className={`w-3.5 h-3.5 ${c.color}`} />
                  {c.label}
                </span>
                {positive ? (
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
                )}
              </div>
              <strong className={`text-sm font-black ${positive ? 'text-emerald-400' : 'text-rose-400'}`}>
                {positive ? '+' : ''}
                {c.val} {c.unit}
              </strong>
            </div>
          );
        })}
      </div>

      {/* Interactive SVG Area/Line Chart */}
      <div className="bg-slate-950/75 border border-slate-800/80 rounded-2xl p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs px-1">
          <span className="font-bold text-slate-300">
            {activeMeta.label} Trendi (Sol {trends[0]?.sol ?? 1} → Sol {analytics.currentSol})
          </span>
          {activePoint && (
            <span className="font-bold px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-100">
              Sol {activePoint.sol}:{' '}
              <b style={{ color: activeMeta.stroke }}>
                {activePoint.val.toLocaleString('tr-TR')} {activeMeta.unit}
              </b>
            </span>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-52 min-w-[460px] select-none">
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = PAD_T + innerH * (1 - t);
              const val = Math.round(minVal + range * t);
              return (
                <g key={t}>
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={W - PAD_R}
                    y2={y}
                    stroke="rgba(148, 163, 184, 0.14)"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={PAD_L - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Shaded area & line */}
            {areaPath && <path d={areaPath} fill={activeMeta.fill} />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={activeMeta.stroke}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Interactive data points */}
            {points.map((p, idx) => {
              const isHov = hoveredIdx === idx || (hoveredIdx === null && idx === points.length - 1);
              return (
                <g
                  key={idx}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHov ? 5.5 : 3.5}
                    fill={isHov ? '#ffffff' : activeMeta.stroke}
                    stroke={activeMeta.stroke}
                    strokeWidth="2"
                  />
                  <text
                    x={p.x}
                    y={H - 8}
                    textAnchor="middle"
                    fill={isHov ? '#f8fafc' : '#64748b'}
                    fontSize="10"
                    fontWeight={isHov ? '700' : '500'}
                  >
                    S{p.sol}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
}
