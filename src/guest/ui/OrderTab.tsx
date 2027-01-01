import type { ReactNode } from 'react';
import {
  Badge,
  Box,
  Button,
  FormField,
  Inline,
  Input,
  SegmentedControl,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { Info, Plus, Tag } from 'lucide-react';
import { describeLine } from '../lib/menuChoices';
import type { GuestProfile } from '../lib/guestStorage';
import type { GuestMenu, GuestOrderType } from '../types/guest';
import { CartLine } from './CartLine';

interface OrderTabProps {
  qrToken: string;
  menu: GuestMenu;
  cart: Record<string, number>;
  onChange: (ref: string, delta: number) => void;
  profile: GuestProfile;
  onProfile: (profile: GuestProfile) => void;
  orderType: GuestOrderType;
  onOrderType: (orderType: GuestOrderType) => void;
  placing: boolean;
  /** The voucher box, placed above Place order. */
  voucher: ReactNode;
  onPlace: () => void;
  onShowMenu: () => void;
  /** The orders this table session has already placed. */
  children?: ReactNode;
}

/** The guest's own tab: what is picked, who is ordering, Place order, and the orders placed so far. */
export function OrderTab({
  qrToken,
  menu,
  cart,
  onChange,
  profile,
  onProfile,
  orderType,
  onOrderType,
  placing,
  voucher,
  onPlace,
  onShowMenu,
  children,
}: OrderTabProps) {
  const picks = Object.entries(cart).filter(([, quantity]) => quantity > 0);
  const picked = picks.reduce((sum, [, quantity]) => sum + quantity, 0);
  const itemsWord = picked === 1 ? 'item' : 'items';
  const canOrder = picked > 0 && profile.name.trim() !== '' && profile.phone.trim() !== '';

  return (
    <Box className="guest-order">
      <Box className="guest-checkout">
        <Box as="section" aria-label="Current order" className="guest-panel">
          <Inline justify="between" className="guest-panel-head">
            <Text as="h2" weight="semibold">
              Current order
            </Text>
            <Badge variant="neutral">{`${picked} ${itemsWord}`}</Badge>
          </Inline>
          {picked === 0 ? (
            <Stack gap="md" align="center" padding="lg">
              <Text color="secondary" align="center">
                Nothing picked yet. Tap a dish on the menu to start your order.
              </Text>
              <Button size="lg" variant="outline" onClick={onShowMenu}>
                See the menu
              </Button>
            </Stack>
          ) : (
            <>
              {picks.map(([ref, quantity]) => {
                const line = describeLine(menu, ref);
                return (
                  <CartLine
                    key={ref}
                    qrToken={qrToken}
                    sellableRef={ref}
                    quantity={quantity}
                    label={line.label}
                    extras={line.extras}
                    onChange={(delta) => onChange(ref, delta)}
                  />
                );
              })}
              <Button
                variant="ghost"
                className="guest-add-more"
                leftIcon={<Plus size={18} aria-hidden="true" />}
                onClick={onShowMenu}
              >
                Add more items
              </Button>
            </>
          )}
        </Box>

        {picked > 0 ? (
          <>
            <Box as="section" aria-label="How you eat" className="guest-panel guest-card">
              <Text as="h3" className="guest-card-title">
                How would you like it?
              </Text>
              <SegmentedControl
                className="guest-order-type"
                aria-label="Dine in or take away"
                value={orderType}
                onChange={onOrderType}
                disabled={placing}
                options={[
                  { value: 'DINE_IN', label: 'Dine in' },
                  { value: 'TAKE_AWAY', label: 'Take away' },
                ]}
              />
            </Box>

            <Box as="section" aria-label="Your details" className="guest-panel guest-card">
              <Text as="h3" className="guest-card-title">
                Your details
              </Text>
              <Stack gap="md">
                <FormField label="Your name" htmlFor="guest-name" required>
                  <Input
                    id="guest-name"
                    autoComplete="name"
                    placeholder="So the staff can call you"
                    value={profile.name}
                    maxLength={60}
                    onChange={(e) => onProfile({ ...profile, name: e.target.value })}
                  />
                </FormField>
                <FormField label="Phone number" htmlFor="guest-phone" required>
                  <Input
                    id="guest-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="10-digit mobile number"
                    value={profile.phone}
                    maxLength={15}
                    onChange={(e) => onProfile({ ...profile, phone: e.target.value })}
                  />
                </FormField>
              </Stack>
            </Box>

            <Box as="section" aria-label="Offers" className="guest-panel guest-card">
              <Inline gap="xs" align="center" className="guest-card-title">
                <Tag size={16} aria-hidden="true" />
                <Text as="h3" className="guest-card-title-text">
                  Offers and vouchers
                </Text>
              </Inline>
              {voucher}
            </Box>

            <Inline gap="xs" align="start" className="guest-order-note">
              <Info size={14} aria-hidden="true" />
              <Text as="span" variant="caption" color="secondary">
                Amounts above include GST. The total is shown once your order is placed. The cafe
                confirms it and prints the kitchen ticket.
              </Text>
            </Inline>

            <Stack gap="sm" className="guest-panel-foot guest-place-bar">
              {!canOrder ? (
                <Text as="span" variant="caption" color="secondary" className="guest-place-hint">
                  Add your name and phone number to place the order.
                </Text>
              ) : null}
              <Button
                fullWidth
                size="lg"
                loading={placing}
                disabled={!canOrder}
                className="guest-place"
                onClick={onPlace}
              >
                {`Place order · ${picked} ${itemsWord}`}
              </Button>
            </Stack>
          </>
        ) : null}
      </Box>
      {children}
    </Box>
  );
}
