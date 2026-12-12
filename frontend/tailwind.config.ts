import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          green: "#176B3A",
          greenDark: "#0F4D29",
          greenLight: "#EAF5ED",
          orange: "#F28C28",
          orangeLight: "#FFF3E5",
          text: "#24352A",
          darkBg: "#0D1A12",
          darkCard: "#14261B",
          darkBorder: "#233D2D"
        }
      },
      fontFamily: {
        sans: ["Inter", "Noto Sans Devanagari", "Noto Sans Gurmukhi", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};
export default config;
