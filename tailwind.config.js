/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
      },
      colors: {
        cine: {
          bg: '#15161B',
          surface: '#1C1E26',
          green: '#5FCB87',
          mint: '#84EFAB',
          text: '#F5F5F5',
          muted: '#969696',
        },
        pump: {
          green: '#5FCB87',
          DEFAULT: '#5FCB87',
          hover: '#84EFAB',
          dark: '#15161B',
          blue: '#2bd6e7',
          blueHover: '#1ec2d2',
        },
        gray: {
          900: '#15161B',
          800: '#1C1E26',
          700: '#272A35',
          600: '#3B3F4E',
        }
      },
      aspectRatio: {
        '16/7': '16 / 7',
        '2/3': '2 / 3',
        '3/2': '3 / 2',
      },
      screens: {
        'xs': '475px',
        'mobile': {'max': '767px'},
      },
      spacing: {
        'safe-area-bottom': 'env(safe-area-inset-bottom, 1rem)',
      },
    },
  },
  plugins: [
    require('tailwindcss-scrollbar'),
  ],
}
