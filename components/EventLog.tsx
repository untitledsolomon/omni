'use client';

import type { LogEntry } from '@/lib/types';

export default function EventLog({ entries }: { entries: LogEntry[] }) {
  return (
    <div className="h-full overflow-y-auto scrollbar-thin panel-surface border-l border-white/5 px-4 py-5">
      <h2 className="text-[10.5px] tracking-[0.18em] font-semibold text-slate-400 uppercase border-b border-white/10 pb-2 mb-3">
        Live event log
      </h2>
      <div className="space-y-1.5">
        {entries.map((e) => (
          <div
            key={e.id}
            className={`text-[11px] px-2.5 py-1.5 rounded border-l-2 ${
              e.alert
                ? 'border-accent-red bg-accent-red/[0.06] text-red-200'
                : 'border-accent-cyan/40 bg-white/[0.02] text-slate-300'
            }`}
          >
            <div className="flex justify-between gap-2">
              <span>{e.text}</span>
              <span className="text-muted whitespace-nowrap text-[10px]">{e.tag}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
