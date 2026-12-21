import { Badge, Box, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import { choicesOf } from '../lib/menuChoices';
import { menuPrice } from '../lib/guestView';
import type { GuestMenuItem } from '../types/guest';
import { Stepper } from './Stepper';

interface MenuItemCardProps {
  item: GuestMenuItem;
  cart: Record<string, number>;
  onChange: (ref: string, delta: number) => void;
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
        width: 52,
        height: 52,
        borderRadius: 'var(--sk-radius-lg)',
        background: `linear-gradient(135deg, hsl(${hue} 75% 58%), hsl(${
          (hue + 40) % 360
        } 70% 42%))`,
      }}
    >
      <Text weight="bold" style={{ color: '#fff', fontSize: '1.35rem' }}>
        {name.trim().charAt(0).toUpperCase()}
      </Text>
    </Box>
  );
}

/** One dish: a colour tile, the name, then a price + ADD row per portion. */
export function MenuItemCard({ item, cart, onChange }: MenuItemCardProps) {
  const choices = choicesOf(item);
  return (
    <Inline align="start" gap="md" py="md" style={item.soldOut ? { opacity: 0.55 } : undefined}>
      <DishTile name={item.name} />
      <Stack gap="sm" flex="1" style={{ minWidth: 0 }}>
        <Inline justify="between" gap="sm">
          <Text weight="semibold" style={{ fontSize: '1.05rem' }}>
            {item.name}
          </Text>
          {item.soldOut ? <Badge variant="neutral">Sold out</Badge> : null}
        </Inline>
        {item.soldOut
          ? null
          : choices.map((choice) => (
              <Inline key={choice.ref} justify="between" gap="sm">
                <Stack gap="none">
                  {choice.portion ? (
                    <Text variant="caption" color="secondary">
                      {choice.portion}
                    </Text>
                  ) : null}
                  <Text weight="bold">{menuPrice(choice.price)}</Text>
                </Stack>
                <Stepper
                  label={choice.label}
                  quantity={cart[choice.ref] ?? 0}
                  onChange={(d) => onChange(choice.ref, d)}
                />
              </Inline>
            ))}
      </Stack>
    </Inline>
  );
}
