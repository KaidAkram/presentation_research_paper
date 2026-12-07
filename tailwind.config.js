/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: { studio: '0 6px 24px rgba(15,23,42,0.05), 0 1px 2px rgba(15,23,42,0.04)' },
      colors: { 'studio-glass': '#FFFFFF',
        cobalt: '#2435D6',
        arena: '#0B1235',
        crimson: '#B81D24',
        studio: '#E6E7EA',
      },
    },
  },
  plugins: [],
}
