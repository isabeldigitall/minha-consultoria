/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Identidade visual — troca as cores pela TUA marca
        noite: "#0E1136",
        pink: "#E91E8B",
        cereja: "#C72151",
        coral: "#E83A4F",
        roxo: "#5E2B97",
        lilas: "#D8C4F0",
        dourado: "#F5C13D",
        limao: "#F0EE6B",
        menta: "#B8F2D8",
        turquesa: "#A8E5E5",
      },
      fontFamily: {
        sans: ["Montserrat", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
