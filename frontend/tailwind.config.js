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
        background: '#0B0F10',
        'background-card': '#12181B',
        'background-subtle': '#161E22',
        'background-hover': '#1E282E',
        surface: {
          50: '#F3F4F6',
          100: '#E5E7EB',
          200: '#9CA3AF',
          300: '#6B7280',
          400: '#4B5563',
          500: '#374151',
          600: '#222B2E',
          700: '#1A2328',
          800: '#12181B',
          900: '#0B0F10',
        },
        border: {
          DEFAULT: '#222B2E',
          subtle: '#1C2428',
          strong: '#323E44',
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
      fontFamily: {
        sans: ['Inter', 'Geist', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
}
