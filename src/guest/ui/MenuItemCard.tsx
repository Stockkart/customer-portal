import { Badge, Box, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import { choicesOf } from '../lib/menuChoices';
import { rupees } from '../lib/guestView';
import type { GuestMenuItem } from '../types/guest';
import { Stepper } from './Stepper';

interface MenuItemCardProps {
  item: GuestMenuItem;
  cart: Record<string, number>;
  onChange: (ref: string, delta: number) => void;
}

export function MenuItemCard({ item, cart, onChange }: MenuItemCardProps) {
  const choices = choicesOf(item);
  const single = choices.length === 1 && choices[0].portion === null;
  return (
    <Box
      bg="surface"
      border
      rounded="lg"
      padding="md"
      style={item.soldOut ? { opacity: 0.6 } : undefined}
    >
      <Stack gap="sm">
        <Inline justify="between" gap="sm">
          <Stack gap="xs" flex="1">
            <Text weight="semibold">{item.name}</Text>
            {single && !item.soldOut ? (
              <Text variant="caption">{rupees(choices[0].price)}</Text>
            ) : null}
          </Stack>
          {item.soldOut ? <Badge variant="neutral">Sold out</Badge> : null}
          {single && !item.soldOut ? (
            <Stepper
              label={choices[0].label}
              quantity={cart[choices[0].ref] ?? 0}
              onChange={(d) => onChange(choices[0].ref, d)}
            />
          ) : null}
        </Inline>
        {!single && !item.soldOut
          ? choices.map((choice) => (
              <Inline key={choice.ref} justify="between" gap="sm" borderTop pt="sm">
                <Stack gap="xs">
                  <Text>{choice.portion}</Text>
                  <Text variant="caption">{rupees(choice.price)}</Text>
                </Stack>
                <Stepper
                  label={choice.label}
                  quantity={cart[choice.ref] ?? 0}
                  onChange={(d) => onChange(choice.ref, d)}
                />
              </Inline>
            ))
          : null}
      </Stack>
    </Box>
  );
}
