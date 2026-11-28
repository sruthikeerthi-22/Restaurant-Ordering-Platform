/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFBF7',
          100: '#FAF7F2',
          200: '#F3EDE2',
          300: '#E8DFCF',
        },
        charcoal: {
          900: '#1E1E24',
          800: '#2D2A32',
          700: '#45414D',
          500: '#6B6875',
        },
        coral: {
          50: '#FFF1ED',
          100: '#FFE0D6',
          200: '#FFC0AD',
          500: '#FF5A36',
          600: '#E84825',
          700: '#C43718',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(30, 30, 36, 0.06)',
        card: '0 2px 12px -2px rgba(30, 30, 36, 0.05)',
      },
    },
  },
  plugins: [],
}
