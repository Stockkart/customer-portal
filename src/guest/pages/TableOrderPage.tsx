import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Badge,
  Box,
  Button,
  CenteredLoader,
  FormField,
  Inline,
  Input,
  Modal,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { cafeGuestApi, GuestApiError } from '../api/cafe-guest.api';
import {
  clearSessionSecret,
  readGuestProfile,
  readSessionSecret,
  saveGuestProfile,
  saveSessionSecret,
} from '../lib/guestStorage';
import { labelsByRef } from '../lib/menuChoices';
import type { GuestMenu } from '../types/guest';
import { MenuItemCard } from '../ui/MenuItemCard';
import { OrderCard } from '../ui/OrderCard';
import { Stepper } from '../ui/Stepper';

export function meta() {
  return [{ title: 'Order from your table' }, { name: 'robots', content: 'noindex' }];
}

const ORDERS_POLL_MS = 5000;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}

/** The page a guest opens by scanning a table's QR code. No login; every price and total is the server's. */
export function TableOrderPage() {
  const { qrToken = '' } = useParams();
  const queryClient = useQueryClient();
  const [secret, setSecret] = useState<string | null>(() => readSessionSecret(qrToken));
  const [profile, setProfile] = useState(readGuestProfile);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  // One key per order attempt: a retry after a lost response sends the same key, so it cannot double-order.
  const attemptKey = useRef<string | null>(null);

  const menu = useQuery({
    queryKey: ['cafe-guest-menu', qrToken],
    queryFn: () => cafeGuestApi.menu(qrToken),
    retry: false,
  });

  const orders = useQuery({
    queryKey: ['cafe-guest-orders', secret],
    queryFn: () => cafeGuestApi.orders(secret as string),
    enabled: secret !== null,
    refetchInterval: ORDERS_POLL_MS,
    retry: false,
  });

  useEffect(() => {
    // 410: the cashier closed the session. Forget it; the next order opens a new one.
    if (orders.error instanceof GuestApiError && orders.error.status === 410) {
      clearSessionSecret(qrToken);
      setSecret(null);
      setNotice('Your table session has ended. You can order again.');
    }
  }, [orders.error, qrToken]);

  const place = useMutation({
    mutationFn: async () => {
      const key = (attemptKey.current ??= crypto.randomUUID());
      const input = {
        name: profile.name.trim(),
        phone: profile.phone.trim(),
        lines: Object.entries(cart)
          .filter(([, quantity]) => quantity > 0)
          .map(([sellableRef, quantity]) => ({ sellableRef, quantity })),
      };
      return secret
        ? cafeGuestApi.reorder(secret, input, key)
        : cafeGuestApi.firstOrder(qrToken, input, key);
    },
    onSuccess: (order) => {
      attemptKey.current = null;
      saveGuestProfile(profile);
      if (order.groupSecret) {
        saveSessionSecret(qrToken, order.groupSecret);
        setSecret(order.groupSecret);
      }
      setCart({});
      setReviewing(false);
      setNotice(`Order #${order.orderNo} placed.`);
      void queryClient.invalidateQueries({ queryKey: ['cafe-guest-orders'] });
    },
    onError: (error) => {
      if (error instanceof GuestApiError && error.status === 410) {
        clearSessionSecret(qrToken);
        setSecret(null);
        attemptKey.current = null;
      }
    },
  });

  const claim = useMutation({
    mutationFn: (orderId: string) => cafeGuestApi.paidClaim(secret as string, orderId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cafe-guest-orders'] }),
  });

  if (menu.isPending) return <CenteredLoader />;
  if (menu.isError || !menu.data) {
    return (
      <Box padding="lg">
        <Alert variant="warning">
          This table is not taking orders right now. Please ask the staff.
        </Alert>
      </Box>
    );
  }

  const data: GuestMenu = menu.data;
  const picked = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const canOrder = picked > 0 && profile.name.trim().length > 0 && profile.phone.trim().length > 0;
  const setQuantity = (ref: string, delta: number) => {
    attemptKey.current = null;
    setCart((c) => ({ ...c, [ref]: Math.max(0, Math.min(20, (c[ref] ?? 0) + delta)) }));
  };

  const labels = labelsByRef(data);
  const picks = Object.entries(cart).filter(([, quantity]) => quantity > 0);
  const jumpTo = (index: number) =>
    document.getElementById(`menu-section-${index}`)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <Box bg="canvas" style={{ minHeight: '100vh' }}>
      <Box style={{ maxWidth: 520, margin: '0 auto', paddingBottom: picked > 0 ? 96 : 24 }}>
        <Box
          bg="canvas"
          position="sticky"
          zIndex="sticky"
          px="md"
          pt="md"
          pb="sm"
          borderBottom
          style={{ top: 0 }}
        >
          <Stack gap="sm">
            <Inline justify="between" gap="sm">
              <Text as="h1" variant="heading3">
                {data.shopName}
              </Text>
              <Badge variant="info">{data.tableName}</Badge>
            </Inline>
            <Text variant="caption">
              {data.pricesIncludeGst ? 'Prices include GST' : 'GST is added to these prices'}
            </Text>
            <Box overflowX="auto" style={{ whiteSpace: 'nowrap', margin: '0 -4px' }}>
              <Inline gap="sm" style={{ padding: '2px 4px' }}>
                {data.sections.map((section, index) => (
                  <Button
                    key={section.title}
                    size="sm"
                    variant="outline"
                    style={{ flexShrink: 0 }}
                    onClick={() => jumpTo(index)}
                  >
                    {section.title}
                  </Button>
                ))}
              </Inline>
            </Box>
          </Stack>
        </Box>

        <Stack gap="lg" px="md" pt="md">
          {notice ? <Alert variant="success">{notice}</Alert> : null}

          {(orders.data ?? []).length ? (
            <Stack gap="sm" as="section" aria-label="Your orders">
              <Text as="h2" variant="title">
                Your orders
              </Text>
              {(orders.data ?? []).map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  menu={data}
                  claiming={claim.isPending}
                  claimFailed={claim.isError && claim.variables === order.id}
                  onPaid={() => claim.mutate(order.id)}
                />
              ))}
            </Stack>
          ) : null}

          <Stack gap="lg" as="section" aria-label="Menu">
            {data.sections.map((section, index) => (
              <Stack
                key={section.title}
                gap="sm"
                id={`menu-section-${index}`}
                style={{ scrollMarginTop: 140 }}
              >
                <Text as="h2" variant="title">
                  {section.title}
                </Text>
                {section.items.map((item) => (
                  <MenuItemCard
                    key={item.sellableRef}
                    item={item}
                    cart={cart}
                    onChange={setQuantity}
                  />
                ))}
              </Stack>
            ))}
          </Stack>
        </Stack>
      </Box>

      {picked > 0 ? (
        <Box
          bg="elevated"
          borderTop
          position="fixed"
          zIndex="sticky"
          px="md"
          pt="sm"
          style={{
            left: 0,
            right: 0,
            bottom: 0,
            paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          }}
        >
          <Box style={{ maxWidth: 520, margin: '0 auto' }}>
            <Button fullWidth size="lg" variant="brand" onClick={() => setReviewing(true)}>
              {`Review order · ${picked} ${picked === 1 ? 'item' : 'items'}`}
            </Button>
          </Box>
        </Box>
      ) : null}

      <Modal open={reviewing} onClose={() => setReviewing(false)} size="full">
        <Modal.Header title="Your order" />
        <Modal.Body>
          <Stack gap="md">
            {picks.map(([ref, quantity]) => (
              <Inline key={ref} justify="between" gap="sm">
                <Text weight="semibold" style={{ flex: 1 }}>
                  {labels[ref] ?? ref}
                </Text>
                <Stepper
                  label={labels[ref] ?? ref}
                  quantity={quantity}
                  onChange={(d) => setQuantity(ref, d)}
                />
              </Inline>
            ))}
            <FormField label="Your name" htmlFor="guest-name" required>
              <Input
                id="guest-name"
                autoComplete="name"
                value={profile.name}
                maxLength={60}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              />
            </FormField>
            <FormField label="Phone number" htmlFor="guest-phone" required>
              <Input
                id="guest-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={profile.phone}
                maxLength={15}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              />
            </FormField>
            {place.isError ? <Alert variant="danger">{messageOf(place.error)}</Alert> : null}
            <Text variant="caption">
              The total is shown once your order is placed. The cafe confirms it and prints the
              kitchen ticket.
            </Text>
          </Stack>
        </Modal.Body>
        <Modal.Footer>
          <Button
            fullWidth
            size="lg"
            variant="brand"
            loading={place.isPending}
            disabled={!canOrder}
            onClick={() => place.mutate()}
          >
            {`Place order (${picked} ${picked === 1 ? 'item' : 'items'})`}
          </Button>
        </Modal.Footer>
      </Modal>
    </Box>
  );
}
