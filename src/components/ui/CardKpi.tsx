'use client';

import { LucideIcon } from 'lucide-react';

export function CardKpi({
  title,
  value,
  subtitle,
  badgeText,
  badgeType = 'neutral',
  icon: Icon,
  iconBgColor = 'bg-indigo-500/20 text-indigo-400',
}: {
  title: string;
  value: string;
  subtitle?: string;
  badgeText?: string;
  badgeType?: 'positive' | 'negative' | 'neutral';
  icon: LucideIcon;
  iconBgColor?: string;
}) {
  const badgeColors = {
    positive: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    negative: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    neutral: 'bg-slate-800 text-slate-400 border-slate-700',
  };

  return (
    <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</span>
        <div className={`p-2.5 rounded-xl ${iconBgColor} transition-transform duration-300 group-hover:scale-110`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-2xl font-extrabold text-slate-100 tracking-tight">{value}</h3>
        <div className="flex items-center space-x-2 mt-2">
          {badgeText && (
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${badgeColors[badgeType]}`}>
              {badgeText}
            </span>
          )}
          {subtitle && <span className="text-[11px] text-slate-500 truncate">{subtitle}</span>}
        </div>
      </div>
    </div>
  );
}
