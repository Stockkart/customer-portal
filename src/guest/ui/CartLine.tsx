import { useQuery } from '@tanstack/react-query';
import { Box, Inline, Text, useDebouncedValue } from '@inventory-platform/ui-kit';
import { cafeGuestApi } from '../api/cafe-guest.api';
import { rupees } from '../lib/guestView';
import { AddButton } from './AddButton';

interface CartLineProps {
  qrToken: string;
  sellableRef: string;
  quantity: number;
  label: string;
  extras: string[];
  onChange: (delta: number) => void;
}

const QUOTE_DELAY_MS = 250;

/** One picked dish with its extras; the line total is the API's quote, never multiplied here. */
export function CartLine({
  qrToken,
  sellableRef,
  quantity,
  label,
  extras,
  onChange,
}: CartLineProps) {
  const settled = useDebouncedValue(quantity, QUOTE_DELAY_MS);
  const quote = useQuery({
    queryKey: ['cafe-guest-quote', qrToken, `${sellableRef} ${settled}`],
    queryFn: () => cafeGuestApi.quote(qrToken, sellableRef, settled),
    retry: false,
  });
  // No number while the quantity is settling, loading or failed: never a stale total.
  const total = settled === quantity && quote.data ? quote.data.lineTotal : null;

  return (
    <Box className="guest-line">
      <Box flex="1" minWidth="0">
        <Text weight="semibold" className="guest-title">
          {label}
        </Text>
        {extras.length ? (
          <Text as="p" variant="caption" color="secondary">
            {extras.join(', ')}
          </Text>
        ) : null}
      </Box>
      <Inline gap="md" className="guest-line-end">
        <AddButton
          label={label}
          quantity={quantity}
          onAdd={() => onChange(1)}
          onRemove={() => onChange(-1)}
        />
        <Text as="span" weight="semibold" className="guest-line-total">
          {total === null ? '' : rupees(total)}
        </Text>
      </Inline>
    </Box>
  );
}
