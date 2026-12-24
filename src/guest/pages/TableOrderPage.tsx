import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Menu, Search } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  AppShell,
  Box,
  CenteredLoader,
  IconButton,
  Inline,
  Input,
  SegmentedControl,
  Stack,
  Text,
  shellChrome,
} from '@inventory-platform/ui-kit';
import { cafeGuestApi, GuestApiError } from '../api/cafe-guest.api';
import {
  clearSessionSecret,
  readGuestProfile,
  readSessionSecret,
  saveGuestProfile,
  saveSessionSecret,
} from '../lib/guestStorage';
import { cannotBeCompleted, groupsOf } from '../lib/menuChoices';
import type { GuestMenu, GuestMenuItem } from '../types/guest';
import { MenuItemCard } from '../ui/MenuItemCard';
import { MenuSidebar } from '../ui/MenuSidebar';
import { ThemeSwitch } from '../ui/ThemeSwitch';
import { OrderCard } from '../ui/OrderCard';
import { OrderTab } from '../ui/OrderTab';
import { DishFilterChips } from '../ui/DishFilterChips';
import {
  NO_FILTER,
  anyFilter,
  chipsWorthShowing,
  passes,
  toggle,
  type DishFilter,
} from '../lib/dishFilter';
import { PortionSheet } from '../ui/PortionSheet';
import { DishSheet } from '../ui/DishSheet';
import { toneClass } from '../lib/guestView';
import { useWideScreen } from '../lib/useWideScreen';

export function meta() {
  return [{ title: 'Order from your table' }, { name: 'robots', content: 'noindex' }];
}

const ORDERS_POLL_MS = 5000;
// Fixed header (64px) and the pinned Menu / Order switch (56px); must match .guest-section in app/styles.css.
const PINNED_HEIGHT = 120;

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
  const [tab, setTab] = useState<'menu' | 'order'>('menu');
  // Phone drawer. Null until first used, so the menu button takes focus only after a close.
  const [drawerOpen, setDrawerOpen] = useState<boolean | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DishFilter>(NO_FILTER);
  const [activeSection, setActiveSection] = useState(0);
  const [customizing, setCustomizing] = useState<GuestMenuItem | null>(null);
  const wide = useWideScreen();
  // Scroll after the Menu tab has rendered: the sidebar can be used from the Order tab too.
  const [scrollTarget, setScrollTarget] = useState<number | null>(null);
  useEffect(() => {
    if (scrollTarget === null) return;
    document.getElementById(`menu-section-${scrollTarget}`)?.scrollIntoView({ behavior: 'smooth' });
    setScrollTarget(null);
  }, [scrollTarget]);
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);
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

  const sections = menu.data?.sections ?? [];
  const available = chipsWorthShowing(sections.flatMap((section) => section.items));
  const needle = query.trim().toLowerCase();
  const matches = (item: GuestMenuItem) =>
    (!needle || item.name.toLowerCase().includes(needle)) && passes(item, filter);
  const counts = sections.map((section) => section.items.filter(matches).length);
  const shownSections = counts.map((count) => (count > 0 ? 1 : 0)).join('');
  useEffect(() => {
    // Light up the section being read.
    if (tab !== 'menu' || !shownSections || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries.find((e) => e.isIntersecting);
        if (top) setActiveSection(Number((top.target as HTMLElement).dataset.sectionIndex));
      },
      // The band that counts as "being read" starts under the pinned bars.
      { rootMargin: `-${PINNED_HEIGHT + 16}px 0px -70% 0px` },
    );
    document.querySelectorAll('[data-section-index]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [tab, shownSections]);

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
  const setQuantity = (ref: string, delta: number) => {
    attemptKey.current = null;
    setCart((c) => ({ ...c, [ref]: Math.max(0, Math.min(20, (c[ref] ?? 0) + delta)) }));
  };
  const customizingGroups = customizing ? groupsOf(customizing, data) : [];
  const jumpTo = (index: number) => {
    setTab('menu');
    setActiveSection(index);
    setScrollTarget(index);
    if (drawerOpen) setDrawerOpen(false);
  };
  const openTab = (next: 'menu' | 'order') => {
    setTab(next);
    window.scrollTo(0, 0);
  };
  const toggleFilter = (key: keyof DishFilter) => setFilter((f) => toggle(f, key));
  const placed = orders.data ?? [];

  return (
    <>
      <AppShell
        mobileOpen={!wide && drawerOpen === true}
        onMobileClose={() => setDrawerOpen(false)}
        mobileMenuButton={
          !wide && !drawerOpen ? (
            <IconButton
              autoFocus={drawerOpen === false}
              label="See all menu sections"
              className={`${shellChrome.mobileMenuFab} guest-menu-button`}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </IconButton>
          ) : undefined
        }
        sidebar={
          <Box className={wide || drawerOpen ? 'guest-rail' : 'guest-rail guest-rail-closed'}>
            <MenuSidebar
              menu={data}
              counts={counts}
              active={tab === 'menu' ? activeSection : null}
              onPick={jumpTo}
              query={query}
              onQuery={(text) => {
                setQuery(text);
                setTab('menu');
              }}
              filter={filter}
              available={available}
              onToggleFilter={(key) => {
                toggleFilter(key);
                setTab('menu');
              }}
              onClose={!wide && drawerOpen ? () => setDrawerOpen(false) : undefined}
            />
          </Box>
        }
        header={
          <Box className={`${shellChrome.headerBar} guest-header`}>
            <Box flex="1" minWidth="0" className={shellChrome.headerTitle}>
              <Text as="h1" truncate variant="title" weight="semibold">
                {data.shopName}
              </Text>
              <Text as="p" truncate variant="caption" color="secondary">
                {`Ordering at ${data.tableName}`}
              </Text>
            </Box>
            <ThemeSwitch />
          </Box>
        }
      >
        <Box as="main" className="guest-main">
          <Box className="guest-tabs">
            <SegmentedControl
              aria-label="Show the menu or your order"
              value={tab}
              onChange={openTab}
              options={[
                { value: 'menu', label: 'Menu' },
                { value: 'order', label: `Order · ${picked}` },
              ]}
            />
          </Box>

          {notice ? (
            <Box mb="sm">
              <Alert variant="success">{notice}</Alert>
            </Box>
          ) : null}

          {tab === 'order' ? (
            <OrderTab
              qrToken={qrToken}
              menu={data}
              cart={cart}
              onChange={setQuantity}
              profile={profile}
              onProfile={setProfile}
              placing={place.isPending}
              error={place.isError ? messageOf(place.error) : null}
              onPlace={() => place.mutate()}
              onShowMenu={() => openTab('menu')}
            >
              {placed.length ? (
                <Stack gap="sm" as="section" aria-label="Your orders">
                  <Text as="h2" weight="semibold">
                    Your orders
                  </Text>
                  {placed.map((order) => (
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
            </OrderTab>
          ) : (
            <Box as="section" aria-label="Menu" className="guest-panel guest-catalog">
              {wide ? null : (
                <Box className="guest-search">
                  <Search size={16} aria-hidden="true" />
                  <Input
                    type="search"
                    aria-label="Search the menu"
                    placeholder="Search the menu"
                    value={query}
                    maxLength={40}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </Box>
              )}
              {/* The filters live in the sidebar; a phone still shows the ones that are on. */}
              {wide ? null : (
                <DishFilterChips filter={filter} available={NO_FILTER} onToggle={toggleFilter} />
              )}
              {counts.every((count) => count === 0) ? (
                <Box padding="lg">
                  <Text color="secondary" align="center">
                    {needle
                      ? `Nothing on the menu matches "${query.trim()}".`
                      : anyFilter(filter)
                      ? 'No dishes match these filters.'
                      : 'The menu is empty right now. Please ask the staff.'}
                  </Text>
                </Box>
              ) : null}
              {data.sections.map((section, index) =>
                counts[index] > 0 ? (
                  <Box
                    key={section.title}
                    id={`menu-section-${index}`}
                    data-section-index={index}
                    className={`guest-section ${toneClass(index)}`}
                  >
                    <Inline gap="sm" className="guest-section-head">
                      <Text as="h2" className="guest-title" weight="bold">
                        {section.title}
                      </Text>
                      <Text as="span" variant="caption" color="secondary">
                        {counts[index]}
                      </Text>
                    </Inline>
                    <Box className="guest-grid">
                      {section.items.filter(matches).map((item) => (
                        <MenuItemCard
                          key={item.sellableRef}
                          item={cannotBeCompleted(item, data) ? { ...item, soldOut: true } : item}
                          cart={cart}
                          onChange={setQuantity}
                          onCustomize={setCustomizing}
                          onReview={() => openTab('order')}
                        />
                      ))}
                    </Box>
                  </Box>
                ) : null,
              )}
            </Box>
          )}
        </Box>
      </AppShell>

      {customizing && customizingGroups.length ? (
        <DishSheet
          key={customizing.sellableRef}
          qrToken={qrToken}
          item={customizing}
          groups={customizingGroups}
          onAdd={(ref, quantity) => {
            setQuantity(ref, quantity);
            setCustomizing(null);
          }}
          onClose={() => setCustomizing(null)}
        />
      ) : (
        <PortionSheet
          item={customizing}
          cart={cart}
          onChange={setQuantity}
          onClose={() => setCustomizing(null)}
        />
      )}
    </>
  );
}
