/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#FBF8EE',
          100: '#F5EED5',
          200: '#EBDCAE',
          300: '#DFC67F',
          400: '#D4AF37',
          500: '#C29B27',
          600: '#A17D1A',
          700: '#7E5F14',
          800: '#5F4611',
          900: '#45320F',
          accent: '#E5A93B',
        },
        terracotta: {
          50: '#FDF4F1',
          100: '#FAE6DE',
          200: '#F3C7B7',
          300: '#E8A086',
          400: '#D97754',
          500: '#C85A32',
          600: '#A84422',
          700: '#88341A',
          800: '#6E2B17',
          900: '#582416',
        },
        espresso: {
          800: '#292524',
          850: '#211D1B',
          900: '#1C1917',
          950: '#0F0D0C',
        },
        parchment: {
          50: '#FAF7F2',
          100: '#F4EFE6',
          200: '#E7DFD1',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'gold-glow': '0 0 20px -5px rgba(212, 175, 55, 0.28)',
        'gold-glow-lg': '0 0 30px -5px rgba(212, 175, 55, 0.38)',
        'terracotta-glow': '0 0 22px -5px rgba(200, 90, 50, 0.28)',
        'crimson-glow': '0 0 22px -5px rgba(159, 18, 57, 0.25)',
      },
    },
  },
  plugins: [],
};
