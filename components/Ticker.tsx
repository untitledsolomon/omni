'use client';

export default function Ticker({ items }: { items: string[] }) {
  const text = items.join('   ·   ');
  return (
    <div className="h-7 shrink-0 bg-black/60 border-t border-white/5 overflow-hidden flex items-center">
      <div className="whitespace-nowrap animate-[ticker_40s_linear_infinite] text-[10.5px] tracking-wide text-muted pl-full">
        {text}
      </div>
      <style jsx>{`
        @keyframes ticker {
          from {
            transform: translateX(100vw);
          }
          to {
            transform: translateX(-100%);
          }
        }
      `}</style>
    </div>
  );
}
