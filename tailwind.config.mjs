/** @type {import('tailwindcss').Config} */

// Design tokens for the Indian Pest Control brand.
// "forest" is the primary brand colour, "brass" a restrained premium accent,
// "paper" the warm canvas. The legacy names (green, blue, mint, sky, ink) are
// kept and mapped onto the new palette so admin screens and existing scripts
// that toggle those classes stay visually consistent.
const forest = {
  50: "#F1F6F3",
  100: "#E3EDE8",
  200: "#C5D8CF",
  300: "#9CBDAE",
  400: "#6A9A86",
  500: "#3F7D68",
  600: "#2A6654",
  700: "#1E5546",
  800: "#174538",
  900: "#11352C",
  950: "#0B241E",
};

export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        forest,
        brass: {
          50: "#FBF6EC",
          100: "#F4EAD5",
          200: "#E9D4AB",
          300: "#DABA7C",
          400: "#C9A05A",
          500: "#B08640",
          600: "#8E6A30",
          700: "#6E5226",
        },
        paper: {
          DEFAULT: "#FAF8F3",
          50: "#FDFCF9",
          100: "#FAF8F3",
          200: "#F3EFE6",
          300: "#E9E3D6",
        },
        line: "#E6E0D4",
        ink: { DEFAULT: "#13201C", soft: "#3A4843", muted: "#5D6B66" },
        // Legacy aliases mapped onto the new palette
        green: { 950: forest[950], 900: forest[800], 700: forest[700] },
        blue: { 700: "#2A5D63" },
        mint: forest[50],
        sky: "#F3F1EA",
      },
      fontFamily: {
        sans: ['"Manrope Variable"', "Manrope", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "Times New Roman", "serif"],
      },
      fontSize: {
        "display-xl": ["clamp(2.75rem, 6.2vw, 5.25rem)", { lineHeight: "1", letterSpacing: "-0.02em" }],
        "display-lg": ["clamp(2.4rem, 5vw, 4.25rem)", { lineHeight: "1.03", letterSpacing: "-0.018em" }],
        "display-md": ["clamp(2rem, 3.8vw, 3.25rem)", { lineHeight: "1.06", letterSpacing: "-0.015em" }],
        "display-sm": ["clamp(1.6rem, 2.6vw, 2.25rem)", { lineHeight: "1.12", letterSpacing: "-0.01em" }],
      },
      maxWidth: { site: "1240px" },
      borderRadius: { "4xl": "2rem" },
      boxShadow: {
        card: "0 1px 2px rgba(19,32,28,0.04), 0 8px 24px -12px rgba(19,32,28,0.10)",
        lift: "0 2px 4px rgba(19,32,28,0.04), 0 24px 48px -20px rgba(17,53,44,0.28)",
        float: "0 30px 80px -30px rgba(11,36,30,0.45)",
      },
      transitionTimingFunction: { soft: "cubic-bezier(0.22, 1, 0.36, 1)" },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
      },
      animation: { float: "float 6s ease-in-out infinite" },
    },
  },
  plugins: [],
};
