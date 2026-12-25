/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
      },
      borderRadius: {
        "m3-xs": "8px",
        "m3-md": "12px",
        "m3-lg": "16px",
        "m3-sheet": "28px",
      },
      colors: {
        primary: "var(--md-sys-color-primary)",
        onPrimary: "var(--md-sys-color-on-primary)",
        primaryContainer: "var(--md-sys-color-primary-container)",
        onPrimaryContainer: "var(--md-sys-color-on-primary-container)",
        secondary: "var(--md-sys-color-secondary)",
        secondaryContainer: "var(--md-sys-color-secondary-container)",
        onSecondaryContainer: "var(--md-sys-color-on-secondary-container)",
        tertiary: "var(--md-sys-color-tertiary)",
        tertiaryContainer: "var(--md-sys-color-tertiary-container)",
        onTertiaryContainer: "var(--md-sys-color-on-tertiary-container)",
        surface: "var(--md-sys-color-surface)",
        onSurface: "var(--md-sys-color-on-surface)",
        onSurfaceVariant: "var(--md-sys-color-on-surface-variant)",
        outline: "var(--md-sys-color-outline)",
        outlineVariant: "var(--md-sys-color-outline-variant)",
        surfaceContainerLowest: "var(--md-sys-color-surface-container-lowest)",
        surfaceContainerLow: "var(--md-sys-color-surface-container-low)",
        surfaceContainer: "var(--md-sys-color-surface-container)",
        surfaceContainerHigh: "var(--md-sys-color-surface-container-high)",
        surfaceContainerHighest: "var(--md-sys-color-surface-container-highest)",
      },
    },
  },
  plugins: [],
};