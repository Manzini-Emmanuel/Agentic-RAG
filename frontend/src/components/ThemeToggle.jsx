import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/**
 * A pill-shaped toggle button that switches between dark and light mode.
 * Pass `className` to control positioning from the parent.
 */
const ThemeToggle = ({ className = '' }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-200 cursor-pointer text-xs font-medium
        ${isDark
          ? 'bg-white/10 border-white/10 text-white/70 hover:bg-white/20 hover:text-white'
          : 'bg-black/5 border-black/10 text-black/60 hover:bg-black/10 hover:text-black'
        } ${className}`}
    >
      {isDark ? (
        <>
          <Sun size={13} aria-hidden="true" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon size={13} aria-hidden="true" />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );
};

export default ThemeToggle;
