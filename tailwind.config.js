/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // neutral ramp
        ink: {
          950: '#07090f',
          900: '#0b0e17',
          850: '#10141f',
          800: '#151a29',
          700: '#1d2436',
          600: '#2a3348',
        },
        // primary — emerald / USDT green
        brand: {
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        // secondary — cyan accent
        accent: {
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
        },
        success: { 400: '#4ade80', 500: '#22c55e' },
        warning: { 400: '#fbbf24', 500: '#f59e0b' },
        error: { 400: '#f87171', 500: '#ef4444' },
      },
      fontFamily: {
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 24px rgba(16, 185, 129, 0.35)' },
          '50%': { boxShadow: '0 0 48px rgba(16, 185, 129, 0.65)' },
        },
        'ticker-scroll': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'float-y': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'pop-in': {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '70%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'pulse-glow': 'pulse-glow 2.4s ease-in-out infinite',
        'ticker-scroll': 'ticker-scroll 30s linear infinite',
        'float-y': 'float-y 4s ease-in-out infinite',
        'pop-in': 'pop-in 0.45s cubic-bezier(0.22, 1.4, 0.4, 1) both',
      },
    },
  },
  plugins: [],
};
