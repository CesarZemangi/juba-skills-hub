/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0B1F3A",
        teal: "#0F766E",
        cyanbrand: "#0891B2",
        violetbrand: "#5B21B6",
      },
    },
  },
  plugins: [],
};
