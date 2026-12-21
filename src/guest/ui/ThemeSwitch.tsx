import { Button, Text, useTheme } from '@inventory-platform/ui-kit';

/** Light / dark switch for the guest; the choice is remembered on this phone. */
export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <Button
      variant="outline"
      size="md"
      aria-label={`Switch to ${next} theme`}
      onClick={toggleTheme}
      style={{ borderRadius: 'var(--sk-radius-full)', flexShrink: 0, fontWeight: 600 }}
    >
      <Text as="span" aria-hidden="true" style={{ fontSize: '1.1rem', marginRight: 6 }}>
        {theme === 'dark' ? '☀️' : '🌙'}
      </Text>
      {theme === 'dark' ? 'Light' : 'Dark'}
    </Button>
  );
}
