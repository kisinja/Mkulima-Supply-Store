import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-heading)", "Playfair Display", "serif"],
        sans: ["var(--font-body)", "DM Sans", "sans-serif"],
      },
      colors: {
        green: Object.fromEntries(
          [50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((n) => [
            n,
            `rgb(var(--green-${n}-rgb) / <alpha-value>)`,
          ]),
        ),
      },
    },
  },
  plugins: [],
};
export default config;
