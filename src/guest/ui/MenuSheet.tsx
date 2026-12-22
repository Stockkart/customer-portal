import { useState } from 'react';
import { Box, Button, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import { UtensilsCrossed, X } from 'lucide-react';
import type { GuestMenuSection } from '../types/guest';

interface MenuSheetProps {
  sections: GuestMenuSection[];
  active: number;
  /** Sections with nothing to show (a search that matches none of their dishes) are left out. */
  visible: ReadonlySet<number>;
  onPick: (index: number) => void;
  /** Lifts the button above the order bar when dishes are in the cart. */
  raised: boolean;
}

/** A phone's way round a long menu: a Menu button that opens the sections with their dish counts. */
export function MenuSheet({ sections, active, visible, onPick, raised }: MenuSheetProps) {
  const [open, setOpen] = useState(false);
  const pick = (index: number) => {
    setOpen(false);
    onPick(index);
  };
  const shown = sections
    .map((section, index) => ({ section, index }))
    .filter((s) => visible.has(s.index));

  return (
    <>
      {open ? (
        <Box
          position="fixed"
          zIndex="modal"
          onClick={() => setOpen(false)}
          style={{ inset: 0, background: 'rgba(0, 0, 0, 0.55)' }}
        />
      ) : null}
      <Box
        position="fixed"
        zIndex="modal"
        px="md"
        style={{
          right: 0,
          bottom: raised ? 88 : 'max(20px, env(safe-area-inset-bottom))',
          left: 0,
          pointerEvents: 'none',
        }}
      >
        <Stack gap="sm" align="end" style={{ maxWidth: 560, margin: '0 auto' }}>
          {open ? (
            <Box
              as="nav"
              aria-label="Menu sections"
              bg="surface"
              style={{
                width: 'min(100%, 320px)',
                maxHeight: '60vh',
                overflowY: 'auto',
                borderRadius: 'var(--sk-radius-lg)',
                boxShadow: 'var(--sk-shadow-lg)',
                padding: '8px 0',
                pointerEvents: 'auto',
              }}
            >
              {shown.map(({ section, index }) => {
                const on = index === active;
                return (
                  <Button
                    key={section.title}
                    fullWidth
                    variant="ghost"
                    aria-current={on ? 'true' : undefined}
                    onClick={() => pick(index)}
                    style={{
                      borderRadius: 0,
                      minHeight: 48,
                      padding: '10px 20px',
                      color: on ? 'var(--sk-color-accent-text)' : 'var(--sk-color-text-primary)',
                      fontWeight: on ? 700 : 400,
                    }}
                  >
                    <Box display="flex" justify="between" align="center" width="full" gap="md">
                      <Text
                        as="span"
                        style={{ textAlign: 'left', color: 'inherit', fontWeight: 'inherit' }}
                      >
                        {section.title}
                      </Text>
                      <Text as="span" style={{ color: 'inherit', fontWeight: 'inherit' }}>
                        {section.items.length}
                      </Text>
                    </Box>
                  </Button>
                );
              })}
            </Box>
          ) : null}
          <Button
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            style={{
              pointerEvents: 'auto',
              borderRadius: 'var(--sk-radius-lg)',
              background: '#1f1f23',
              color: '#fff',
              boxShadow: 'var(--sk-shadow-lg)',
              minHeight: 48,
              padding: '0 20px',
            }}
          >
            <Inline gap="sm" align="center">
              {open ? (
                <X size={16} aria-hidden="true" />
              ) : (
                <UtensilsCrossed size={16} aria-hidden="true" />
              )}
              <Text as="span" weight="semibold" style={{ color: '#fff' }}>
                {open ? 'Close' : 'Menu'}
              </Text>
            </Inline>
          </Button>
        </Stack>
      </Box>
    </>
  );
}
