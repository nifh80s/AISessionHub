import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#f3f7f7",
          100: "#dbe7e7",
          200: "#bccfce",
          300: "#90aeae",
          400: "#5f8888",
          500: "#456f70",
          600: "#35585b",
          700: "#2d484a",
          800: "#273a3d",
          900: "#223133",
          950: "#11191a"
        },
        ember: {
          400: "#ff9d5c",
          500: "#f47a3c",
          600: "#d65e1d"
        }
      },
      fontFamily: {
        sans: ["'Space Grotesk'", "ui-sans-serif", "system-ui"],
        mono: ["'IBM Plex Mono'", "ui-monospace", "monospace"]
      },
      boxShadow: {
        panel: "0 18px 40px rgba(17, 25, 26, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
