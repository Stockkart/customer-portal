import { Button, Inline, Text } from '@inventory-platform/ui-kit';

interface StepperProps {
  label: string;
  quantity: number;
  onChange: (delta: number) => void;
}

/** "Add" until something is picked, then − qty +. Big targets: it is used with one thumb. */
export function Stepper({ label, quantity, onChange }: StepperProps) {
  if (quantity === 0) {
    return (
      <Button
        size="lg"
        variant="brandOutline"
        aria-label={`Add one ${label}`}
        onClick={() => onChange(1)}
      >
        Add
      </Button>
    );
  }
  return (
    <Inline gap="sm">
      <Button
        size="lg"
        variant="brandOutline"
        aria-label={`Remove one ${label}`}
        onClick={() => onChange(-1)}
      >
        −
      </Button>
      <Text
        weight="semibold"
        align="center"
        aria-label={`${label} quantity`}
        style={{ minWidth: 24 }}
      >
        {quantity}
      </Text>
      <Button size="lg" variant="brandOutline" aria-label={`Add one ${label}`} onClick={() => onChange(1)}>
        +
      </Button>
    </Inline>
  );
}
