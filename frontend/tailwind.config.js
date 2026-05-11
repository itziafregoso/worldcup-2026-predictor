/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: { 400: '#FFD700', 500: '#FFC107', 600: '#FFB300' },
        pitch: { 900: '#0a0f1e', 800: '#0d1529', 700: '#131e3a' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(135deg, #0a0f1e 0%, #1a0a3e 50%, #0a1a2e 100%)',
        'card-gradient': 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
        'gold-gradient': 'linear-gradient(135deg, #FFD700, #FF8C00)',
        'blue-gradient': 'linear-gradient(135deg, #1e40af, #7c3aed)',
        'green-gradient': 'linear-gradient(135deg, #065f46, #047857)',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0,0,0,0.4)',
        gold: '0 0 20px rgba(255, 215, 0, 0.3)',
        neon: '0 0 30px rgba(99, 102, 241, 0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 8s linear infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
}
