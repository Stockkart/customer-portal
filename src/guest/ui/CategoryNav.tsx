import { Button, Stack, Text } from '@inventory-platform/ui-kit';
import type { GuestMenuSection } from '../types/guest';

interface CategoryNavProps {
  sections: GuestMenuSection[];
  active: number;
  onPick: (index: number) => void;
  /** Where the sticky list starts: just under the page's sticky search box. */
  top?: number;
}

/** The sections down the side of a wide screen; a phone uses the Menu button (MenuSheet). */
export function CategoryNav({ sections, active, onPick, top = 78 }: CategoryNavProps) {
  return (
    <Stack
      as="nav"
      aria-label="Menu categories"
      gap="none"
      borderRight
      position="sticky"
      bg="canvas"
      zIndex="sticky"
      style={{
        top,
        alignSelf: 'start',
        maxHeight: `calc(100vh - ${top + 16}px)`,
        overflowY: 'auto',
      }}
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
              background: on ? 'var(--sk-color-accent-soft)' : 'transparent',
              color: on ? 'var(--sk-color-accent-text)' : 'var(--sk-color-text-secondary)',
              borderRight: on ? '3px solid var(--sk-color-accent)' : '3px solid transparent',
              fontWeight: on ? 600 : 400,
            }}
          >
            <Text
              as="span"
              className="guest-title"
              style={{ font: 'inherit', color: 'inherit' }}
            >{`${section.title} (${section.items.length})`}</Text>
          </Button>
        );
      })}
    </Stack>
  );
}
