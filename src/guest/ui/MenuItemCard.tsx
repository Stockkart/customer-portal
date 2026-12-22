import { Badge, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import { choicesOf } from '../lib/menuChoices';
import { menuPrice } from '../lib/guestView';
import type { GuestMenuItem } from '../types/guest';
import { AddButton } from './AddButton';

interface MenuItemCardProps {
  item: GuestMenuItem;
  cart: Record<string, number>;
  onChange: (ref: string, delta: number) => void;
  /** Open the portion chooser for a dish with portions. */
  onCustomize: (item: GuestMenuItem) => void;
}

/** One dish row: name and prices, ADD on the right. Portions are picked in a sheet. */
export function MenuItemCard({ item, cart, onChange, onCustomize }: MenuItemCardProps) {
  const choices = choicesOf(item);
  // Only a real choice (Half / Full) needs the sheet; a single portion adds straight away.
  const customizable = choices.length > 1;
  const quantity = choices.reduce((sum, c) => sum + (cart[c.ref] ?? 0), 0);
  const priceLine = choices[0].portion
    ? choices.map((c) => `${c.portion} ${menuPrice(c.price)}`).join(' · ')
    : menuPrice(choices[0].price);
  return (
    <Inline align="center" gap="md" style={{ padding: '20px 0', opacity: item.soldOut ? 0.5 : 1 }}>
      <Stack gap="xs" flex="1" style={{ minWidth: 0 }}>
        <Text
          className="guest-title"
          weight="medium"
          style={{ fontSize: '1.0625rem', lineHeight: 1.35, color: 'var(--guest-dish)' }}
        >
          {item.name}
        </Text>
        <Text weight="medium" style={{ fontSize: '0.9375rem', color: 'var(--guest-dish)' }}>
          {priceLine}
        </Text>
      </Stack>
      {item.soldOut ? (
        <Badge variant="neutral">Sold out</Badge>
      ) : customizable ? (
        <AddButton
          customizable
          label={item.name}
          quantity={quantity}
          onAdd={() => onCustomize(item)}
          onRemove={() => onCustomize(item)}
        />
      ) : (
        <AddButton
          label={choices[0].label}
          quantity={quantity}
          onAdd={() => onChange(choices[0].ref, 1)}
          onRemove={() => onChange(choices[0].ref, -1)}
        />
      )}
    </Inline>
  );
}
