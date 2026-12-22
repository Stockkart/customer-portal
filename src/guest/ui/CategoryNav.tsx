import { Button, Stack } from '@inventory-platform/ui-kit';
import type { GuestMenuSection } from '../types/guest';

interface CategoryNavProps {
  sections: GuestMenuSection[];
  active: number;
  onPick: (index: number) => void;
}

/** The sections down the side of a wide screen; a phone uses the Menu button (MenuSheet). */
export function CategoryNav({ sections, active, onPick }: CategoryNavProps) {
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
