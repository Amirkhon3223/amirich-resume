/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        ink: '#0d1526',
        muted: '#54607a',
        line: '#dde4f0',
        mist: '#eff3fa',
        accent: {
          DEFAULT: '#2350e6',
          deep: '#1a3fc0',
          soft: '#dbe5ff',
        },
      },
      fontFamily: {
        sans: ['"Onest Variable"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: ['clamp(2.5rem, 4.4vw, 4rem)', { lineHeight: '1.04', letterSpacing: '-0.035em' }],
        heading: ['clamp(1.875rem, 3vw, 2.75rem)', { lineHeight: '1.1', letterSpacing: '-0.03em' }],
        title: ['1.375rem', { lineHeight: '1.3', letterSpacing: '-0.015em' }],
      },
      borderRadius: {
        panel: '1.75rem',
      },
    },
  },
};
