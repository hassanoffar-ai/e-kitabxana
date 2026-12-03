import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          deep: "#24123F",
          dark: "#38205C",
          royal: "#59358C",
          primary: "#7651B5",
          soft: "#A88BD7",
          lavender: "#D8C9EF",
          bg: "#F7F4FC",
          white: "#FFFFFF",
          text: "#21172D",
          muted: "#756B82",
          border: "#E9E1F1",
        },
        navy: {
          900: "#24123F",
          800: "#38205C",
        },
      },
      fontFamily: {
        display: [
          "Georgia",
          "Cambria",
          "Palatino Linotype",
          "Times New Roman",
          "serif",
        ],
        sans: [
          "Segoe UI",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "Cascadia Code",
          "Consolas",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "soft-scale": {
          "0%": { opacity: "0", transform: "scale(0.97)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "soft-scale": "soft-scale 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      },
    },
  },
  plugins: [],
};

export default config;
