/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        ink: "#10202b",
        green: { 950: "#083824", 900: "#0a4a31", 700: "#0e6b45" },
        blue: { 700: "#0b4f86" },
        mint: "#eaf4ef",
        sky: "#eaf2fa",
      },
      borderRadius: { "4xl": "2rem" },
      fontFamily: {
        sans: ["Instrument Sans", "system-ui", "sans-serif"],
        serif: ["Fraunces", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
