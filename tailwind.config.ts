import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        atelier: {
          50: "#faf8f5",
          100: "#f4f0eb",
          200: "#e8ded2",
          300: "#d7c5b2",
          400: "#be9b7b",
          500: "#ab815d",
          600: "#8f6747",
          700: "#745139",
          800: "#5e4231",
          900: "#4e382b",
          950: "#2a1e16",
        },
      },
    },
  },
  plugins: [],
};

export default config;
