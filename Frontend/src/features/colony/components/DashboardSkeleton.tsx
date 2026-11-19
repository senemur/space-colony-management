'use client';

import React from 'react';

export default function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 w-full space-y-6 animate-pulse">
      {/* Hero Skeleton */}
      <section className="relative overflow-hidden rounded-3xl border border-rose-900/30 bg-slate-950/80 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="w-full md:w-80 h-72 rounded-2xl bg-slate-900/80 flex items-center justify-center">
          <div className="w-32 h-32 rounded-full bg-rose-950/40 border border-rose-900/40" />
        </div>
        <div className="flex-1 w-full space-y-4">
          <div className="h-8 w-48 bg-slate-800 rounded-xl" />
          <div className="h-4 w-72 bg-slate-800/60 rounded-lg" />
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="h-20 bg-slate-900/80 rounded-xl border border-slate-800" />
            <div className="h-20 bg-slate-900/80 rounded-xl border border-slate-800" />
            <div className="h-20 bg-slate-900/80 rounded-xl border border-slate-800" />
          </div>
          <div className="h-10 bg-slate-900/60 rounded-xl" />
        </div>
      </section>

      {/* Resources Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="h-32 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-slate-800" />
              <div className="w-12 h-4 bg-slate-800 rounded" />
            </div>
            <div className="space-y-2">
              <div className="w-24 h-4 bg-slate-800 rounded" />
              <div className="w-full h-2 bg-slate-800/80 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      {/* Buildings & Crew Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="h-6 w-36 bg-slate-800 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 bg-slate-900/60 border border-slate-800 rounded-2xl p-4" />
            ))}
          </div>
        </div>
        <div className="h-72 bg-slate-900/60 border border-slate-800 rounded-2xl p-5" />
      </div>
    </div>
  );
}
