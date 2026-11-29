/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
      },
      colors: {
        pump: {
          green: '#55f992',
          DEFAULT: '#55f992',
          hover: '#42e07e',
          dark: '#0e3a1f',
          blue: '#2bd6e7',
          blueHover: '#1ec2d2',
        },
        gray: {
          900: '#0c1017', // Deep slate crypto dark
          800: '#141a24', // Slightly lighter for surfaces
          700: '#1f2735', // For borders or hover states
          600: '#374151', // For secondary text or icons
        }
      },
      aspectRatio: {
        '16/7': '16 / 7', // Custom aspect ratio
        '2/3': '2 / 3', // Common for posters
        '3/2': '3 / 2',
      },
      screens: {
        'xs': '475px',    // Extra small screens
        'mobile': {'max': '767px'}, // Target mobile specifically (useful for overrides)
      },
      spacing: {
        // Adds padding for the notch/home bar area on iOS devices
        'safe-area-bottom': 'env(safe-area-inset-bottom, 1rem)', // Added a fallback value
      },
      // Add other customizations like fontFamily if needed
    },
  },
  plugins: [
    // Add the scrollbar plugin here
    require('tailwindcss-scrollbar'),
    // You might also want the forms plugin for better form styling
    // require('@tailwindcss/forms'),
    // Or the typography plugin for prose styling
    // require('@tailwindcss/typography'),
     // Or line-clamp for text truncation
    
  ],
}