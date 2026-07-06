import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B0D10",
        panel: "#13161B",
        line: "#23272E",
        ember: "#E0432B",
        emberDim: "#7A2A1F",
        mint: "#3FD8A4",
        bone: "#EDEAE2",
        dim: "#8A8F98",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
