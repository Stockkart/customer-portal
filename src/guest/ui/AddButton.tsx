import { Box, Button, Stack, Text } from '@inventory-platform/ui-kit';

interface AddButtonProps {
  /** What one tap adds, for screen readers ("Malai Chaap · Half"). */
  label: string;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
  /** The dish has portions: the tap opens the portion chooser. */
  customizable?: boolean;
}

const BOX = { minWidth: 96, borderRadius: 'var(--sk-radius-md)' } as const;
const ON_ACCENT = { color: 'var(--sk-color-on-accent)', padding: '0 12px', fontSize: '1.2rem' };

/** Food-app ADD button: outlined ADD+, then a filled − qty + once something is picked. */
export function AddButton({ label, quantity, onAdd, onRemove, customizable }: AddButtonProps) {
  return (
    <Stack gap="xs" align="center" flexShrink={0}>
      {quantity === 0 ? (
        <Button
          size="lg"
          variant="ghost"
          aria-label={customizable ? `Add ${label}` : `Add one ${label}`}
          onClick={onAdd}
          style={{
            ...BOX,
            border: '1px solid var(--sk-color-accent)',
            background: 'var(--sk-color-bg-surface)',
            color: 'var(--sk-color-accent-text)',
            fontWeight: 700,
            letterSpacing: '0.06em',
            boxShadow: 'var(--sk-shadow-sm)',
          }}
        >
          ADD
          <Text
            as="span"
            weight="bold"
            style={{ marginLeft: 4, fontSize: '0.9rem', color: 'inherit' }}
          >
            +
          </Text>
        </Button>
      ) : (
        <Box
          display="inline-flex"
          align="center"
          justify="between"
          style={{ ...BOX, background: 'var(--sk-color-accent)', boxShadow: 'var(--sk-shadow-sm)' }}
        >
          <Button
            size="lg"
            variant="ghost"
            aria-label={customizable ? `Change ${label}` : `Remove one ${label}`}
            onClick={onRemove}
            style={ON_ACCENT}
          >
            −
          </Button>
          <Text
            weight="bold"
            aria-label={`${label} quantity`}
            style={{ color: 'var(--sk-color-on-accent)' }}
          >
            {quantity}
          </Text>
          <Button
            size="lg"
            variant="ghost"
            aria-label={customizable ? `Add more ${label}` : `Add one ${label}`}
            onClick={onAdd}
            style={ON_ACCENT}
          >
            +
          </Button>
        </Box>
      )}
      {customizable ? (
        <Text variant="micro" color="muted">
          customizable
        </Text>
      ) : null}
    </Stack>
  );
}
