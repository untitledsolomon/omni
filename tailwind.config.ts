import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#05070a',
          900: '#0a0f14',
          850: '#0d141b',
          800: '#111a22',
          700: '#1a2530',
        },
        accent: {
          cyan: '#4fd6e8',
          amber: '#f0a83c',
          green: '#5fe3a0',
          red: '#f2545b',
        },
        muted: '#7b8a96',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        mono: ['var(--font-mono)'],
      },
      boxShadow: {
        glow: '0 0 24px -6px rgba(79,214,232,0.35)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};

export default config;
