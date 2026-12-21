import { Box, Button, Text } from '@inventory-platform/ui-kit';

interface StepperProps {
  label: string;
  quantity: number;
  onChange: (delta: number) => void;
}

const PILL = { borderRadius: 'var(--sk-radius-full)', minWidth: 104 } as const;
const ON_ACCENT = { color: 'var(--sk-color-on-accent)', padding: '0 14px', fontSize: '1.25rem' };

/** ADD until something is picked, then one pill with − qty +. Big targets: used with one thumb. */
export function Stepper({ label, quantity, onChange }: StepperProps) {
  if (quantity === 0) {
    return (
      <Button
        size="lg"
        variant="ghost"
        aria-label={`Add one ${label}`}
        onClick={() => onChange(1)}
        style={{
          ...PILL,
          background: 'var(--sk-color-accent-soft)',
          color: 'var(--sk-color-accent-text)',
          fontWeight: 700,
          letterSpacing: '0.04em',
        }}
      >
        ADD +
      </Button>
    );
  }
  return (
    <Box
      display="inline-flex"
      align="center"
      justify="between"
      style={{ ...PILL, background: 'var(--sk-color-accent)', boxShadow: 'var(--sk-shadow-sm)' }}
    >
      <Button
        size="lg"
        variant="ghost"
        aria-label={`Remove one ${label}`}
        onClick={() => onChange(-1)}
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
        aria-label={`Add one ${label}`}
        onClick={() => onChange(1)}
        style={ON_ACCENT}
      >
        +
      </Button>
    </Box>
  );
}
