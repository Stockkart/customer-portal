import { Button, Inline, Modal, Stack, Text } from '@inventory-platform/ui-kit';
import { choicesOf } from '../lib/menuChoices';
import { menuPrice } from '../lib/guestView';
import type { GuestMenuItem } from '../types/guest';
import { useWideScreen } from '../lib/useWideScreen';
import { AddButton } from './AddButton';
import { BOTTOM_SHEET } from './sheetStyle';

interface PortionSheetProps {
  item: GuestMenuItem | null;
  cart: Record<string, number>;
  onChange: (ref: string, delta: number) => void;
  onClose: () => void;
}

/** Pick Half / Full (or any portion) of one dish. */
export function PortionSheet({ item, cart, onChange, onClose }: PortionSheetProps) {
  const wide = useWideScreen();
  if (!item) return null;
  return (
    <Modal open onClose={onClose} size="sm" style={wide ? undefined : BOTTOM_SHEET}>
      <Modal.Header
        title={
          <Text as="span" variant="title" className="guest-title">
            {item.name}
          </Text>
        }
      />
      <Modal.Body>
        <Stack gap="md">
          <Text variant="caption" color="secondary">
            Choose a portion
          </Text>
          {choicesOf(item).map((choice) => (
            <Inline key={choice.ref} justify="between" gap="md">
              <Stack gap="none">
                <Text weight="semibold">{choice.portion}</Text>
                <Text variant="caption" color="secondary">
                  {menuPrice(choice.price)}
                </Text>
              </Stack>
              <AddButton
                label={choice.label}
                quantity={cart[choice.ref] ?? 0}
                onAdd={() => onChange(choice.ref, 1)}
                onRemove={() => onChange(choice.ref, -1)}
              />
            </Inline>
          ))}
        </Stack>
      </Modal.Body>
      <Modal.Footer>
        <Button fullWidth size="lg" variant="brand" onClick={onClose}>
          Done
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
