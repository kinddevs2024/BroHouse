import withMT from "@material-tailwind/react/utils/withMT";

/** @type {import('tailwindcss').Config} */
export default withMT({
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@material-tailwind/react/components/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@material-tailwind/react/theme/components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Doctor Palette
        'gold': '#2A7FBA',
        'gold-dark': '#1F6AA1',
        'bg-primary': '#222222',
        'bg-secondary': '#49535A',
        'bg-secondary-alt': '#DDDDDD',
        'text-primary': '#FFFFFF',
        'text-secondary': '#DDDDDD',
        // Keep old colors for backward compatibility during transition
        'barber-gold': '#2A7FBA',
        'barber-olive': '#1F6AA1',
        'barber-dark': '#222222',
        'barber-light': '#DDDDDD',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        heading: ['Montserrat', 'Oswald', 'system-ui', 'sans-serif'],
      },
      screens: {
        'xs': '475px',
      },
    },
  },
  plugins: [],
})
