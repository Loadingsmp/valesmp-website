import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Onest", "system-ui", "sans-serif"], px: ["Tiny5", "monospace"] },
      colors: {
        page: "#0a0a0c",
        card: "#151518",
        lift: "#202025",
        line: "#2b2b31",
        soft: "#8f8f99",
        go: "#35d32f",
      },
    },
  },
  plugins: [],
} satisfies Config;
