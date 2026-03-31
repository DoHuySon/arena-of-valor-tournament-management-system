import { useTheme } from "../../context/ThemeContext";

export default function ThemeTogglerTwo() {
  const { theme, toggleTheme } = useTheme();

  const nextLabel =
    theme === "moba" ? "Light" : theme === "light" ? "Cyber" : "Moba";

  return (
    <button
      onClick={toggleTheme}
      className="inline-flex items-center justify-center rounded-full bg-brand-accent px-4 py-2 text-xs font-semibold text-white shadow-[0_0_15px_var(--color-brand-glow)] hover:bg-brand-accent/90"
    >
      {`Theme: ${theme.toUpperCase()} → ${nextLabel}`}
    </button>
  );
}
