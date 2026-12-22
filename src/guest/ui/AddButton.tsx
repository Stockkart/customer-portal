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

const BOX = { width: 112, minHeight: 44, borderRadius: 10 } as const;
const ON_ACCENT = { color: 'var(--sk-color-on-accent)', padding: '0 12px', fontSize: '1.2rem' };

/** Food-app ADD button: pink ADD with a corner +, then a filled − qty + once something is picked. */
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
            position: 'relative',
            border: '1px solid var(--guest-red)',
            background: 'var(--sk-color-accent-soft)',
            color: 'var(--sk-color-accent-text)',
            fontSize: '1.1rem',
            fontWeight: 600,
          }}
        >
          ADD
          <Text
            as="span"
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 3,
              right: 8,
              fontSize: '1rem',
              lineHeight: 1,
              color: 'inherit',
            }}
          >
            +
          </Text>
        </Button>
      ) : (
        <Box
          display="inline-flex"
          align="center"
          justify="between"
          style={{ ...BOX, background: 'var(--sk-color-accent)' }}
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
          customisable
        </Text>
      ) : null}
    </Stack>
  );
}
