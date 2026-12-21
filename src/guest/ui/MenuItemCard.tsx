import { Badge, Box, Inline, Stack, Text } from '@inventory-platform/ui-kit';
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

/** A steady colour per dish name, so the list is not a wall of grey without photos. */
function hueOf(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

function DishTile({ name }: { name: string }) {
  const hue = hueOf(name);
  return (
    <Box
      display="flex"
      align="center"
      justify="center"
      flexShrink={0}
      aria-hidden="true"
      style={{
        width: 72,
        height: 72,
        borderRadius: 'var(--sk-radius-lg)',
        background: `linear-gradient(135deg, hsl(${hue} 75% 60%), hsl(${
          (hue + 40) % 360
        } 70% 40%))`,
        boxShadow: 'var(--sk-shadow-sm)',
      }}
    >
      <Text weight="bold" style={{ color: '#fff', fontSize: '1.6rem' }}>
        {name.trim().charAt(0).toUpperCase()}
      </Text>
    </Box>
  );
}

/** One dish row: tile, name and prices, ADD on the right. Portions are picked in a sheet. */
export function MenuItemCard({ item, cart, onChange, onCustomize }: MenuItemCardProps) {
  const choices = choicesOf(item);
  const customizable = choices.length > 1 || choices[0].portion !== null;
  const quantity = choices.reduce((sum, c) => sum + (cart[c.ref] ?? 0), 0);
  const priceLine = customizable
    ? choices.map((c) => `${c.portion} ${menuPrice(c.price)}`).join(' · ')
    : menuPrice(choices[0].price);
  return (
    <Inline align="center" gap="md" py="md" style={item.soldOut ? { opacity: 0.5 } : undefined}>
      <DishTile name={item.name} />
      <Stack gap="xs" flex="1" style={{ minWidth: 0 }}>
        <Text weight="semibold" style={{ fontSize: '1.05rem' }}>
          {item.name}
        </Text>
        <Text variant="caption" color="secondary">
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
