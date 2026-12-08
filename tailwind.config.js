/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif']
      },
      colors: {
        brand: {
          navy: '#0D1427',
          deep: '#101A30',
          surface: '#162440',
          elevated: '#1E3052',
          border: '#283F66',
          cobalt: '#234ED2',
          cobaltHover: '#1C40B3',
          sky: '#7DB2F5',
          teal: '#139F87',
          tealDark: '#0F7E6B',
          mint: '#2DD4BF',
          gold: '#F6B137',
          goldLight: '#FBD96F'
        }
      }
    }
  },
  plugins: []
};
