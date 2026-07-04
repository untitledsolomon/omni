'use client';

import { useEffect, useState } from 'react';

interface Stat {
  label: string;
  value: number | string;
  accent?: string;
}

export default function TopBar({ stats }: { stats: Stat[] }) {
  const [time, setTime] = useState('--:--:--');

  useEffect(() => {
    const tick = () => setTime(new Date().toISOString().substring(11, 19));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="flex items-center justify-between gap-4 px-5 py-3 panel-surface border-b border-white/5 z-30">
      <div className="flex items-center gap-3">
        <div className="h-7 w-7 rounded-full border-2 border-accent-cyan/70 relative shrink-0">
          <div className="absolute inset-[3px] rounded-full border border-accent-cyan/40" />
        </div>
        <div>
          <h1 className="text-[15px] tracking-[0.25em] font-semibold text-slate-100 leading-none">OMNI</h1>
          <p className="text-[10px] tracking-[0.15em] text-muted mt-1 leading-none">
            OPEN-DATA AWARENESS CONSOLE
          </p>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-6 font-mono-num text-[11px]">
        {stats.map((s) => (
          <div key={s.label} className="text-right leading-tight">
            <div className={`text-[15px] font-semibold ${s.accent ?? 'text-accent-amber'}`}>{s.value}</div>
            <div className="text-[9px] tracking-[0.1em] text-muted">{s.label}</div>
          </div>
        ))}
        <div className="text-right leading-tight border-l border-white/10 pl-6">
          <div className="text-[15px] font-semibold text-slate-200">{time}</div>
          <div className="text-[9px] tracking-[0.1em] text-muted">UTC</div>
        </div>
      </div>
    </header>
  );
}
