import type { Config } from "tailwindcss";

// Token warna sesuai design system di rencana kerja.
export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#1d4ed8", soft: "#dbe6ff" },
        dark: { DEFAULT: "#0f172a", 2: "#1e293b" },
        accent: { DEFAULT: "#f97316", soft: "#ffedd5" },
        success: { DEFAULT: "#16a34a", soft: "#dcfce7" },
        danger: { DEFAULT: "#dc2626", soft: "#fee2e2" },
        bg: "#f8fafc",
        body: "#475569",
      },
      fontFamily: {
        heading: ["var(--font-heading)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      borderRadius: { card: "16px", btn: "12px" },
    },
  },
  plugins: [],
} satisfies Config;
