import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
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
import type { GuestMenu, GuestMenuItem } from '../types/guest';
import { MenuItemCard } from '../ui/MenuItemCard';
import { ThemeSwitch } from '../ui/ThemeSwitch';
import { OrderCard } from '../ui/OrderCard';
import { AddButton } from '../ui/AddButton';
import { CategoryNav } from '../ui/CategoryNav';
import { MenuSheet } from '../ui/MenuSheet';
import { PortionSheet } from '../ui/PortionSheet';
import { useWideScreen } from '../lib/useWideScreen';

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
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState(0);
  const [customizing, setCustomizing] = useState<GuestMenuItem | null>(null);
  const wide = useWideScreen();
  // Sections fold like a food-app menu: the first starts open, a tap on a header or chip opens one.
  const [openSections, setOpenSections] = useState<ReadonlySet<number>>(() => new Set([0]));
  // Scroll after the section has opened, so the page does not jump to a stale position.
  const [scrollTarget, setScrollTarget] = useState<number | null>(null);
  useEffect(() => {
    if (scrollTarget === null) return;
    document.getElementById(`menu-section-${scrollTarget}`)?.scrollIntoView({ behavior: 'smooth' });
    setScrollTarget(null);
  }, [scrollTarget]);
  useEffect(() => {
    // Keep the lit chip visible in the sideways-scrolling chip row.
    document
      .querySelector(`[data-chip-index="${activeSection}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [activeSection]);
  const toggleSection = (index: number) =>
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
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

  const sectionCount = menu.data?.sections.length ?? 0;
  useEffect(() => {
    // Light up the chip of the section being read.
    if (!sectionCount || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries.find((e) => e.isIntersecting);
        if (top) setActiveSection(Number((top.target as HTMLElement).dataset.sectionIndex));
      },
      { rootMargin: '-80px 0px -70% 0px' },
    );
    document.querySelectorAll('[data-section-index]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sectionCount]);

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
      if (!secret) return cafeGuestApi.firstOrder(qrToken, input, key);
      try {
        return await cafeGuestApi.reorder(secret, input, key);
      } catch (error) {
        if (!(error instanceof GuestApiError && error.status === 410)) throw error;
        // The cashier ended this session while the guest was choosing. The 410 came before any
        // order was made, so the same lines go in as the first order of a new session, under a
        // new key; otherwise the guest's order would vanish behind a "session ended" notice.
        clearSessionSecret(qrToken);
        return cafeGuestApi.firstOrder(qrToken, input, crypto.randomUUID());
      }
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
  const jumpTo = (index: number) => {
    setActiveSection(index);
    setOpenSections((prev) => new Set(prev).add(index));
    setScrollTarget(index);
  };
  const itemsWord = picked === 1 ? 'item' : 'items';

  // A search shows every matching dish at once; without one the sections fold as before.
  const needle = query.trim().toLowerCase();
  const matches = (item: GuestMenuItem) => !needle || item.name.toLowerCase().includes(needle);
  const visibleSections = new Set(
    data.sections.flatMap((section, index) => (section.items.some(matches) ? [index] : [])),
  );
  const sectionOpen = (index: number) => wide || needle !== '' || openSections.has(index);

  return (
    <Box bg="canvas" style={{ minHeight: '100vh' }}>
      <Box
        style={{
          maxWidth: wide ? 1100 : 560,
          margin: '0 auto',
          paddingBottom: picked > 0 ? 112 : 32,
        }}
      >
        <Box px={wide ? 'xl' : 'md'} pt="lg" pb="md">
          <Stack gap="xs">
            <Inline justify="between" align="start" gap="sm">
              <Text as="h1" variant="heading1" style={{ lineHeight: 1.1 }}>
                {data.shopName}
              </Text>
              <ThemeSwitch />
            </Inline>
            <Inline gap="sm" flexWrap>
              <Box
                px="sm"
                py="xs"
                style={{
                  background: 'var(--sk-color-accent-soft)',
                  borderRadius: 'var(--sk-radius-full)',
                }}
              >
                <Text
                  variant="caption"
                  weight="semibold"
                  style={{ color: 'var(--sk-color-accent-text)' }}
                >
                  {`Ordering at ${data.tableName}`}
                </Text>
              </Box>
              <Text variant="caption" color="secondary">
                {data.pricesIncludeGst ? 'Prices include GST' : 'GST is added to these prices'}
              </Text>
            </Inline>
          </Stack>
        </Box>
        <Box
          style={{
            height: 3,
            background: 'var(--sk-gradient-brand-horizontal)',
            opacity: 0.8,
            margin: wide ? '0 32px' : '0 16px',
            borderRadius: 2,
          }}
        />

        <Box
          style={
            wide
              ? {
                  display: 'grid',
                  gridTemplateColumns: '260px 1fr',
                  gap: 32,
                  padding: '16px 32px 0',
                }
              : undefined
          }
        >
          {wide ? (
            <CategoryNav sections={data.sections} active={activeSection} onPick={jumpTo} />
          ) : null}

          <Stack gap="lg" px={wide ? 'none' : 'md'} pt="sm" style={{ minWidth: 0 }}>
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

            <Input
              type="search"
              aria-label="Search the menu"
              placeholder={`Search in ${data.shopName}`}
              value={query}
              maxLength={40}
              onChange={(e) => setQuery(e.target.value)}
            />
            {needle && visibleSections.size === 0 ? (
              <Text color="secondary" align="center">
                {`Nothing on the menu matches "${query.trim()}".`}
              </Text>
            ) : null}

            <Stack gap={wide ? 'xl' : 'sm'} as="section" aria-label="Menu">
              {data.sections.map((section, index) =>
                visibleSections.has(index) ? (
                  <Box
                    key={section.title}
                    id={`menu-section-${index}`}
                    data-section-index={index}
                    style={{ scrollMarginTop: wide ? 16 : 64 }}
                  >
                    {wide ? (
                      <Text as="h2" variant="heading3" style={{ marginBottom: 4 }}>
                        {section.title}
                      </Text>
                    ) : (
                      <Button
                        fullWidth
                        variant="ghost"
                        aria-expanded={openSections.has(index)}
                        aria-controls={`menu-items-${index}`}
                        onClick={() => toggleSection(index)}
                        style={{ borderRadius: 0, padding: '14px 4px', minHeight: 52 }}
                      >
                        <Box display="flex" justify="between" align="center" width="full" gap="sm">
                          <Text as="h2" variant="title" style={{ textAlign: 'left' }}>
                            {`${section.title} (${section.items.length})`}
                          </Text>
                          <Text
                            aria-hidden="true"
                            weight="bold"
                            color="secondary"
                            style={{
                              transition: 'transform 150ms',
                              transform: openSections.has(index) ? 'rotate(180deg)' : 'none',
                            }}
                          >
                            ⌄
                          </Text>
                        </Box>
                      </Button>
                    )}
                    {sectionOpen(index) ? (
                      <Box id={`menu-items-${index}`}>
                        {section.items.filter(matches).map((item, i) => (
                          <Box key={item.sellableRef} borderTop={i > 0}>
                            <MenuItemCard
                              item={item}
                              cart={cart}
                              onChange={setQuantity}
                              onCustomize={setCustomizing}
                            />
                          </Box>
                        ))}
                      </Box>
                    ) : null}
                    {wide ? null : <Box borderBottom />}
                  </Box>
                ) : null,
              )}
            </Stack>

            <Text variant="caption" color="muted" align="center">
              Ordering by stockkart.co.in
            </Text>
          </Stack>
        </Box>
      </Box>

      {picked > 0 ? (
        <Box
          position="fixed"
          zIndex="sticky"
          px="md"
          style={{
            left: 0,
            right: 0,
            bottom: 0,
            paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
          }}
        >
          <Box style={{ maxWidth: 560, margin: '0 auto' }}>
            <Button
              fullWidth
              size="lg"
              variant="brand"
              aria-label={`Review order, ${picked} ${itemsWord}`}
              onClick={() => setReviewing(true)}
              style={{
                background: 'var(--sk-gradient-brand-horizontal)',
                boxShadow: 'var(--sk-shadow-lg)',
                borderRadius: 'var(--sk-radius-lg)',
              }}
            >
              <Box display="flex" justify="between" align="center" width="full">
                <Text weight="bold" style={{ color: '#fff' }}>
                  {`${picked} ${itemsWord} added`}
                </Text>
                <Text weight="bold" style={{ color: '#fff' }}>
                  View order ›
                </Text>
              </Box>
            </Button>
          </Box>
        </Box>
      ) : null}

      {wide || reviewing || customizing ? null : (
        <MenuSheet
          sections={data.sections}
          active={activeSection}
          visible={visibleSections}
          onPick={jumpTo}
          raised={picked > 0}
        />
      )}

      <PortionSheet
        item={customizing}
        cart={cart}
        onChange={setQuantity}
        onClose={() => setCustomizing(null)}
      />

      <Modal open={reviewing} onClose={() => setReviewing(false)} size="full">
        <Modal.Header title="Your order" />
        <Modal.Body>
          <Stack gap="md">
            {picks.map(([ref, quantity]) => (
              <Inline key={ref} justify="between" gap="sm">
                <Text weight="semibold" style={{ flex: 1 }}>
                  {labels[ref] ?? ref}
                </Text>
                <AddButton
                  label={labels[ref] ?? ref}
                  quantity={quantity}
                  onAdd={() => setQuantity(ref, 1)}
                  onRemove={() => setQuantity(ref, -1)}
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
            {`Place order · ${picked} ${itemsWord}`}
          </Button>
        </Modal.Footer>
      </Modal>
    </Box>
  );
}
