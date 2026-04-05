import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: "#39ff14",
        "accent-hover": "#2ecc10",
      },
      fontFamily: {
        display: ["Barlow Condensed", "sans-serif"],
        body: ["Plus Jakarta Sans", "sans-serif"],
      },
      boxShadow: {
        "green-glow": "0 0 20px rgba(57, 255, 20, 0.25)",
        "green-glow-sm": "0 0 10px rgba(57, 255, 20, 0.15)",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-in-out",
        "slide-up": "slideUp 0.4s ease-out",
        "pulse-green": "pulseGreen 2s infinite",
        "spin-slow": "spin 3s linear infinite",
        marquee: "marquee 25s linear infinite",
      },
    },
  },
};

export default config;
