import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OMNI — Global Awareness Console',
  description: 'Open-data geospatial awareness dashboard: live flights, satellites, seismic activity, and public CCTV.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-base-950 text-slate-200 font-display antialiased overflow-hidden h-screen w-screen">
        {children}
      </body>
    </html>
  );
}
