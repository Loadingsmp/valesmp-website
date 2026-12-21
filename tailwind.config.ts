import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem", screens: { "2xl": "1200px" } },
    extend: {
      fontFamily: {
        px: ["Tiny5", "monospace"],
      },
      colors: {
        page: "#141923",
        navy: { 900: "#1d2338", 800: "#232b45", 700: "#293453", 600: "#3b4674" },
        slate: { 900: "#1c2026", 800: "#21262d", 700: "#272c34", 600: "#2e343c", 500: "#3a414b" },
        em: { hi: "#a6f07a", light: "#4fd85a", base: "#22a53c", dark: "#14662c" },
        au: { hi: "#fff3a6", light: "#ffcf4e", base: "#f09a22", dark: "#a85c10" },
        ink: { 100: "#ffffff", 200: "#dfe6f2", 300: "#aab4c3", 400: "#7d8797" },
      },
      keyframes: {
        bob: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(calc(-2px * var(--s)))" } },
        spin: { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        bob: "bob 3s steps(6) infinite",
        rays: "spin 120s linear infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
