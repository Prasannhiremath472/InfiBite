import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          50: "#fbf8f5",
          100: "#f5eee6",
          200: "#ebdccf",
          300: "#dbc1af",
          400: "#c7a08b",
          500: "#b5836c",
          600: "#9c6853",
          700: "#7f5140",
          800: "#684336",
          900: "#4a2c1d", // Rich roasted coffee brown
          950: "#2e1b15", // Deep espresso
        },
        coffee: {
          50: "#fbf8f5",
          100: "#f5eee6",
          200: "#ebdccf",
          300: "#dbc1af",
          400: "#c7a08b",
          500: "#b5836c",
          600: "#8d5b45",
          700: "#6e4332",
          800: "#543326",
          900: "#3e2723", // Classic dark roast
          950: "#271712", // Intense espresso bean
          cream: "#FAF5EE",
          latte: "#EADCC9",
          caramel: "#C59B63",
          mocha: "#5D4037",
        },
        brand: {
          dark: "#3E2723", // Rich Coffee Brown Primary
          deep: "#271712",
          roast: "#4A2C1D",
          sage: "#5D4037",
          brass: "#C59B63", // Warm golden caramel
          cream: "#FAF5EE",
          charcoal: "#201715",
          slate: "#4A3E3B",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        soft: "0 2px 10px 0 rgba(62, 39, 35, 0.04), 0 1px 2px 0 rgba(62, 39, 35, 0.02)",
        card: "0 1px 3px 0 rgba(62, 39, 35, 0.06), 0 1px 2px -1px rgba(62, 39, 35, 0.06)",
        elevated: "0 10px 25px -3px rgba(62, 39, 35, 0.08), 0 4px 6px -4px rgba(62, 39, 35, 0.04)",
        plaque: "0 20px 40px -15px rgba(46, 27, 21, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        serif: ["Playfair Display", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
