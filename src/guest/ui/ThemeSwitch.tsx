import { Button, useTheme } from '@inventory-platform/ui-kit';
import { Moon, Sun } from 'lucide-react';

/** Light / dark switch for the guest; the choice is remembered on this phone. */
export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  const Icon = theme === 'dark' ? Sun : Moon;
  return (
    <Button
      variant="outline"
      aria-label={`Switch to ${next} theme`}
      onClick={toggleTheme}
      style={{
        width: 44,
        height: 44,
        padding: 0,
        flexShrink: 0,
        borderRadius: 'var(--sk-radius-full)',
        borderColor: 'var(--sk-color-border-default)',
        color: 'var(--sk-color-text-primary)',
      }}
    >
      <Icon size={20} aria-hidden="true" />
    </Button>
  );
}
