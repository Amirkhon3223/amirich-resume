/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        ink: '#0c0e11',
        coal: '#171a1f',
        slate: '#262b32',
        steel: '#939ba5',
        frost: '#eceff2',
        signal: '#62f0bb',
      },
      fontFamily: {
        sans: ['"Mona Sans"', '"Mona Fallback"', 'system-ui', 'sans-serif'],
      },
    },
  },
};
