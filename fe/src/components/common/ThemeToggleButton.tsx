import { useTheme } from "../../context/ThemeContext";
import { FaPalette } from "react-icons/fa";

export const ThemeToggleButton: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="w-full flex items-center justify-center h-10 rounded-theme border border-theme bg-brand-surface text-brand-text-main transition-all hover:bg-brand-surface-soft hover:border-brand-accent/50 hover:text-brand-accent"
      title={`Theme: ${theme === "moba" ? "Moba" : theme === "light" ? "Light" : "Cyber"}`}
    >
      <FaPalette className="size-4" />
    </button>
  );
};
