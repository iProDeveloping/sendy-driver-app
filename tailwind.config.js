/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FFF8F3',
          100: '#FFE4CC',
          200: '#FFCFA3',
          300: '#FFB37A',
          400: '#FF9751',
          500: '#D96727',
          600: '#B5531E',
          700: '#913F16',
          800: '#6D2B0E',
          900: '#491706',
        },
        sendy: {
          orange: '#D96727',
          green: '#2E6B4F',
          sage: '#D8E6D3',
          sand: '#F1E7C6',
          cream: '#F5EFE6',
          ink: '#16231B',
          dark: '#1A1A1A',
        },
      },
    },
  },
  plugins: [],
};
