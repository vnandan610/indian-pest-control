/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        ink: "#0f1f2a",
        green: { 50: "#f1f8f4", 100: "#dcefe4", 950: "#062b1c", 900: "#0a4a31", 800: "#0c5a3b", 700: "#0e6b45", 600: "#13804f", 500: "#1d9a60" },
        blue: { 700: "#0b4f86" },
        navy: { 950: "#06161f", 900: "#0a2433", 800: "#0f3045" },
        mint: "#eaf4ef",
        sky: "#eaf2fa",
        sand: "#f7f8f6",
      },
      borderRadius: { "4xl": "2rem" },
      boxShadow: {
        soft: "0 1px 2px rgba(15,31,42,.04), 0 8px 24px -12px rgba(15,31,42,.12)",
        lift: "0 2px 4px rgba(15,31,42,.04), 0 24px 48px -20px rgba(15,31,42,.22)",
        glow: "0 10px 30px -10px rgba(14,107,69,.45)",
      },
      fontFamily: {
        sans: ["Instrument Sans", "system-ui", "sans-serif"],
        serif: ["Fraunces", "Georgia", "serif"],
      },
      maxWidth: { site: "1200px" },
    },
  },
  plugins: [],
};
