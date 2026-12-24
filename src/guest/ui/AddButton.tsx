import { Box, Button, Text } from '@inventory-platform/ui-kit';

interface AddButtonProps {
  /** What one tap adds, for screen readers ("Malai Chaap · Half"). */
  label: string;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
  /** The dish has portions or extras: + and − open its chooser. */
  customizable?: boolean;
}

/** "Add" for a dish not picked yet, then the Sell screen's − quantity + stepper. */
export function AddButton({ label, quantity, onAdd, onRemove, customizable }: AddButtonProps) {
  if (quantity === 0) {
    return (
      <Button size="lg" variant="outline" aria-label={`Add one ${label}`} onClick={onAdd}>
        Add
      </Button>
    );
  }
  return (
    <Box className="guest-stepper">
      <Button
        size="lg"
        variant="ghost"
        aria-label={customizable ? `Change ${label}` : `Remove one ${label}`}
        onClick={onRemove}
      >
        −
      </Button>
      <Text as="span" weight="semibold" aria-label={`${label} quantity`}>
        {quantity}
      </Text>
      <Button
        size="lg"
        variant="ghost"
        aria-label={customizable ? `Add more ${label}` : `One more ${label}`}
        onClick={onAdd}
      >
        +
      </Button>
    </Box>
  );
}
