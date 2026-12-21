import { Box, Button, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import type { GuestMenuSection } from '../types/guest';

interface CategoryNavProps {
  sections: GuestMenuSection[];
  active: number;
  onPick: (index: number) => void;
  /** Sidebar on a wide screen, a sticky chip row on a phone. */
  wide: boolean;
}

export function CategoryNav({ sections, active, onPick, wide }: CategoryNavProps) {
  if (wide) {
    return (
      <Stack
        as="nav"
        aria-label="Menu categories"
        gap="none"
        borderRight
        position="sticky"
        bg="canvas"
        zIndex="sticky"
        style={{ top: 16, alignSelf: 'start', maxHeight: 'calc(100vh - 32px)', overflowY: 'auto' }}
      >
        {sections.map((section, index) => {
          const on = index === active;
          return (
            <Button
              key={section.title}
              variant="ghost"
              aria-current={on ? 'true' : undefined}
              onClick={() => onPick(index)}
              style={{
                justifyContent: 'flex-start',
                textAlign: 'left',
                borderRadius: 0,
                padding: '12px 16px',
                minHeight: 44,
                whiteSpace: 'normal',
                lineHeight: 1.35,
                background: on
                  ? 'linear-gradient(90deg, transparent, var(--sk-color-accent-soft))'
                  : 'transparent',
                color: on ? 'var(--sk-color-accent-text)' : 'var(--sk-color-text-primary)',
                borderRight: on ? '3px solid var(--sk-color-accent)' : '3px solid transparent',
                fontWeight: on ? 600 : 400,
              }}
            >
              {`${section.title} (${section.items.length})`}
            </Button>
          );
        })}
      </Stack>
    );
  }
  return (
    <Box
      as="nav"
      aria-label="Menu categories"
      position="sticky"
      zIndex="sticky"
      py="sm"
      overflowX="auto"
      style={{
        top: 0,
        whiteSpace: 'nowrap',
        background: 'color-mix(in srgb, var(--sk-color-bg-canvas) 90%, transparent)',
        backdropFilter: 'blur(10px)',
        scrollbarWidth: 'none',
      }}
    >
      <Inline gap="sm" px="md">
        {sections.map((section, index) => {
          const on = index === active;
          return (
            <Button
              key={section.title}
              size="sm"
              variant="ghost"
              aria-pressed={on}
              data-chip-index={index}
              onClick={() => onPick(index)}
              style={{
                flexShrink: 0,
                borderRadius: 'var(--sk-radius-full)',
                border: `1px solid ${
                  on ? 'var(--sk-color-accent)' : 'var(--sk-color-border-default)'
                }`,
                background: on ? 'var(--sk-color-accent-soft)' : 'var(--sk-color-bg-surface)',
                color: on ? 'var(--sk-color-accent-text)' : 'var(--sk-color-text-primary)',
                fontWeight: 600,
              }}
            >
              {section.title}
              <Text as="span" variant="caption" color="muted" style={{ marginLeft: 6 }}>
                {section.items.length}
              </Text>
            </Button>
          );
        })}
      </Inline>
    </Box>
  );
}
