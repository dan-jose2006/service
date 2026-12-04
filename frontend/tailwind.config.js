/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#f8fafc',
        'background-card': '#ffffff',
        'background-subtle': '#f1f5f9',
        'background-hover': '#f1f5f9',
        surface: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
        border: {
          DEFAULT: '#e2e8f0',
          subtle: '#eef2f7',
          strong: '#cbd5e1',
        },
        emerald: {
          DEFAULT: '#10B981',
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
          950: '#022C22',
        },
        rice: {
          gold: '#EAB308',
          leaf: '#10B981',
          soil: '#78350F',
          stalk: '#84CC16',
        },
      },
      boxShadow: {
        panel: '0 2px 12px -4px rgba(15, 23, 42, 0.06)',
        'panel-hover': '0 10px 28px -14px rgba(15, 23, 42, 0.22)',
      },
      fontFamily: {
        sans: ['Inter', 'Geist', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
}
