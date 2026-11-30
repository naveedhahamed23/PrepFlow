/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        primary: {
          DEFAULT: "#3B82F6",
          light: "#60A5FA",
          dark: "#2563EB",
        },
        secondary: "#60A5FA",
        accent: "#3B82F6",
        bg: {
          DEFAULT: "#080B12",
          card: "#141B2A",
          "card-2": "#101522",
          hover: "#192337",
          border: "#263247",
        },
        text: {
          DEFAULT: "#F8FAFC",
          muted: "#94A3B8",
          subtle: "#64748B",
        },
        success: "#22C55E",
        warning: "#F59E0B",
        danger: "#EF4444",
        dsa: "#3B82F6",
        aptitude: "#60A5FA",
        interview: "#2563EB",
        resume: "#93C5FD",
        studytime: "#1D4ED8",
      },
      boxShadow: {
        glow: "0 0 24px -14px rgba(59, 130, 246, 0.42)",
        "glow-sm": "0 0 14px -8px rgba(96, 165, 250, 0.28)",
        card: "0 8px 24px -16px rgba(0, 0, 0, 0.7)",
        "card-blue": "0 8px 24px -16px rgba(0, 0, 0, 0.7)",
        "card-hover": "0 10px 24px -16px rgba(0, 0, 0, 0.7)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "grid-pattern":
          "linear-gradient(to right, rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.06) 1px, transparent 1px)",
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-slow": "float 10s ease-in-out infinite",
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        shimmer: "shimmer 2s linear infinite",
        "spin-slow": "spin 8s linear infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-20px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-1000px 0" },
          "100%": { backgroundPosition: "1000px 0" },
        },
      },
      borderRadius: {
        xl: "0.75rem",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
    },
  },
  plugins: [],
};
