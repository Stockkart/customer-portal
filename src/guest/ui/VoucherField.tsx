import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, FormField, Inline, Input, Stack, Text } from '@inventory-platform/ui-kit';
import { cafeGuestApi } from '../api/cafe-guest.api';
import { rupees } from '../lib/guestView';
import type { GuestOffer, GuestPlaceOrderInput } from '../types/guest';

interface VoucherFieldProps {
  qrToken: string;
  offers: GuestOffer[];
  /** The code on this order; empty when none. */
  code: string;
  onCode: (code: string) => void;
  /** The order as it would be placed. */
  input: GuestPlaceOrderInput;
  disabled: boolean;
}

/** The customer's voucher: pick a running offer or type a code; the API says what it takes off. */
export function VoucherField({
  qrToken,
  offers,
  code,
  onCode,
  input,
  disabled,
}: VoucherFieldProps) {
  const [typed, setTyped] = useState('');
  // A voucher is limited per phone number, so the API is only asked once the number is whole.
  const hasPhone = input.phone.replace(/\D/g, '').length >= 10;
  const preview = useQuery({
    queryKey: ['cafe-guest-voucher', qrToken, code, input.phone, input.lines],
    queryFn: () => cafeGuestApi.voucher(qrToken, { ...input, voucherCode: code }),
    enabled: code !== '' && hasPhone && input.lines.length > 0,
    retry: false,
  });

  if (code) {
    return (
      <Stack gap="xs">
        {preview.data ? (
          <Alert variant="success">
            {`${preview.data.code} applied: ${rupees(preview.data.discount)} off. You pay ${rupees(
              preview.data.amount,
            )}.`}
          </Alert>
        ) : null}
        {preview.isError ? <Alert variant="danger">{preview.error.message}</Alert> : null}
        {!hasPhone ? <Text variant="caption">Add your phone number to use {code}.</Text> : null}
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => onCode('')}>
          Remove voucher
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap="sm">
      {offers.map((offer) => (
        <Inline key={offer.code} gap="sm" justify="between">
          <Text weight="semibold">{offer.text}</Text>
          <Button
            variant="outline"
            size="sm"
            aria-label={`Apply ${offer.code}`}
            disabled={disabled}
            onClick={() => onCode(offer.code)}
          >
            Apply
          </Button>
        </Inline>
      ))}
      <FormField label="Voucher code" htmlFor="guest-voucher">
        <Inline gap="sm">
          <Input
            id="guest-voucher"
            autoCapitalize="characters"
            value={typed}
            maxLength={20}
            disabled={disabled}
            onChange={(e) => setTyped(e.target.value.toUpperCase())}
          />
          <Button
            variant="outline"
            disabled={disabled || typed.trim() === ''}
            onClick={() => {
              onCode(typed.trim());
              setTyped('');
            }}
          >
            Apply
          </Button>
        </Inline>
      </FormField>
    </Stack>
  );
}
