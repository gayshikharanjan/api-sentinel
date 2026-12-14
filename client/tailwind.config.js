export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effaf7', 100: '#d7f2e7', 200: '#b2e4d3', 300: '#7fd0b8',
          400: '#4ab598', 500: '#2a9a7f', 600: '#1d7d68', 700: '#196454',
          800: '#175144', 900: '#144338',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
