import { Minus, Plus } from 'lucide-react';
import { Box, Button, Text } from '@inventory-platform/ui-kit';

interface AddButtonProps {
  /** What one tap adds, for screen readers ("Malai Chaap · Half"). */
  label: string;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
  /** The dish has portions or extras: + opens its sheet and − its lines on the Order tab. */
  customizable?: boolean;
}

/** A + for a dish not picked yet, then the Sell screen's − quantity + stepper. */
export function AddButton({ label, quantity, onAdd, onRemove, customizable }: AddButtonProps) {
  const picked = quantity > 0;
  const addLabel = customizable
    ? `Add ${picked ? 'more ' : ''}${label}`
    : `${picked ? 'One more' : 'Add one'} ${label}`;
  return (
    <Box className={picked ? 'guest-stepper' : 'guest-add'}>
      {picked ? (
        <>
          <Button
            size="lg"
            variant="ghost"
            aria-label={customizable ? `Change ${label}` : `Remove one ${label}`}
            onClick={onRemove}
          >
            <Minus size={16} strokeWidth={2.5} aria-hidden="true" />
          </Button>
          <Text as="span" weight="semibold" aria-label={`${label} quantity`}>
            {quantity}
          </Text>
        </>
      ) : null}
      {/* The same button before and after the first tap, so keyboard focus stays on it. */}
      <Button size="lg" variant="ghost" aria-label={addLabel} onClick={onAdd}>
        <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
      </Button>
    </Box>
  );
}
