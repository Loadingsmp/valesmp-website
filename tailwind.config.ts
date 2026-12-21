import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1240px" } },
    extend: {
      fontFamily: {
        display: ["Outfit", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        pixel: ["Silkscreen", "monospace"],
      },
      colors: {
        night: { 950: "#050b07", 900: "#08120b", 850: "#0b1810", 800: "#0f1f15", 700: "#16301f", 600: "#1f4229" },
        leaf: { 900: "#06420d", 700: "#089a17", 500: "#2be01c", 300: "#71f521", 100: "#c6ff9a" },
        gold: { 900: "#3a1a06", 700: "#b8620e", 500: "#ffb31a", 300: "#ffd24a", 100: "#fff3a6" },
        frost: { 400: "#8fa597", 200: "#c7d6cb", 50: "#eef8ec" },
      },
      keyframes: {
        rise: { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        bob: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        shine: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: {
        rise: "rise .6s cubic-bezier(.2,.8,.2,1) both",
        bob: "bob 5s ease-in-out infinite",
        shine: "shine 3.5s linear infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
