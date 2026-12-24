/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        space: '#070B14',
        surface: '#101827',
        'surface-elevated': '#152033',
        cyan: {
          glow: '#00D9FF',
        },
        violet: {
          accent: '#8B5CF6',
        },
        emerald: {
          ok: '#10B981',
        },
        amber: {
          warn: '#F59E0B',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 32px -8px rgba(0, 217, 255, 0.28)',
        'glow-violet': '0 0 32px -8px rgba(139, 92, 246, 0.28)',
      },
    },
  },
  plugins: [],
};
