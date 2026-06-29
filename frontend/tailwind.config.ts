import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        house: {
          red: {
            DEFAULT: "#EF4444",
            glow: "#EF444433",
            dark: "#7F1D1D",
            text: "#FCA5A5"
          },
          blue: {
            DEFAULT: "#3B82F6",
            glow: "#3B82F633",
            dark: "#1E3A8A",
            text: "#93C5FD"
          },
          green: {
            DEFAULT: "#10B981",
            glow: "#10B98133",
            dark: "#065F46",
            text: "#6EE7B7"
          },
          yellow: {
            DEFAULT: "#F59E0B",
            glow: "#F59E0B33",
            dark: "#78350F",
            text: "#FCD34D"
          }
        }
      },
      backgroundImage: {
        'glass-gradient': 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%)',
        'dark-radial': 'radial-gradient(circle at center, #0F172A 0%, #020617 100%)',
      },
      animation: {
        'spin-slow': 'spin 12s linear infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      }
    },
  },
  plugins: [],
};
export default config;
