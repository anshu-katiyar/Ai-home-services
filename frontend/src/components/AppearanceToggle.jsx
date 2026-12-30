
import { FaMoon, FaSun } from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";

export default function AppearanceToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-slate-500 dark:text-slate-300">
        Appearance
      </span>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
        aria-pressed={isDark}
        className={`relative flex h-10 w-[68px] items-center rounded-full border p-1 transition-all duration-300 ${
          isDark
            ? "border-blue-400/30 bg-slate-800"
            : "border-slate-200 bg-slate-100"
        }`}
      >
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full text-white shadow-md transition-all duration-300 ${
            isDark
              ? "translate-x-7 bg-blue-600"
              : "translate-x-0 bg-amber-500"
          }`}
        >
          {isDark ? <FaMoon /> : <FaSun />}
        </span>
      </button>
    </div>
  );
}
