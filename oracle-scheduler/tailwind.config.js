/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // This line is important
  ],
  theme: {
    extend: {
      colors: {
        primary: '#ffffff',
        secondary: '#000000',
        accent: '#0866ff',
        'accent-600': '#2ea78f',
        muted: '#f6f7f8',
      },
      backgroundImage: {
        'accent-gradient': 'linear-gradient(90deg, #0866ff 0%, #60e0c9 100%)',
        'frosted': 'radial-gradient(circle at 10% 10%, rgba(64,193,172,0.06), transparent 10%), radial-gradient(circle at 90% 90%, rgba(46,167,143,0.04), transparent 10%)'
      },
      keyframes: {
        'float-up': {
          '0%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
          '100%': { transform: 'translateY(0)' },
        },
        'pulse-accent': {
          '0%': { boxShadow: '0 0 0 0 rgba(64,193,172,0.6)' },
          '70%': { boxShadow: '0 0 0 10px rgba(64,193,172,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(64,193,172,0)' },
        }
      },
      animation: {
        'float-up': 'float-up 3s ease-in-out infinite',
        'pulse-accent': 'pulse-accent 2s ease-out infinite'
      },
      ringWidth: {
        '3': '3px'
      },
      transitionProperty: {
        'transform-shadow': 'transform, box-shadow'
      },
      boxShadow: {
        soft: '0 6px 18px rgba(16,24,40,0.08)',
      },
      borderRadius: {
        'lg-2': '0.75rem',
      },
    },
  },
  plugins: [],
}