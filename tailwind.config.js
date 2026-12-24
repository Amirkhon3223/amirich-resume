/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        ink: '#15181a',
        graphite: '#454d50',
        steel: '#a9b1b4',
        frost: '#f3f5f5',
        wall: '#cfd6d9',
        ceiling: '#e4e8ea',
        floor: { far: '#aab3b7', near: '#d6dcde' },
        signal: '#ff5a36',
      },
      fontFamily: {
        sans: ['"Hanken Grotesk"', '"Hanken Fallback"', 'system-ui', 'sans-serif'],
      },
    },
  },
};
