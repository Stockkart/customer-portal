import {
  type ComponentProps,
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useParams } from 'react-router';
import {
  BadgePercent,
  ChevronRight,
  Menu,
  ReceiptText,
  Search,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import { useSidebarSwipe } from '@inventory-platform/shell';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  AppShell,
  Box,
  Button,
  CenteredLoader,
  Inline,
  Input,
  SegmentedControl,
  Stack,
  Text,
  Toast,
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
import type { GuestMenu, GuestMenuItem, GuestOrderType } from '../types/guest';
import { MenuItemCard } from '../ui/MenuItemCard';
import { MenuSidebar } from '../ui/MenuSidebar';
import { ThemeSwitch } from '../ui/ThemeSwitch';
import { ShopLogo } from '../ui/ShopLogo';
import { OrderCard } from '../ui/OrderCard';
import { OrderTab } from '../ui/OrderTab';
import { VoucherField } from '../ui/VoucherField';
import { FoodFilter } from '../ui/FoodFilter';
import {
  NO_FILTER,
  anyFilter,
  filtersWorthShowing,
  passes,
  type DishFilter,
} from '../lib/dishFilter';
import { DishSheet } from '../ui/DishSheet';
import { toneClass } from '../lib/guestView';
import { useWideScreen } from '../lib/useWideScreen';

export function meta() {
  return [{ title: 'Order from your table' }, { name: 'robots', content: 'noindex' }];
}

const ORDERS_POLL_MS = 5000;
const TOAST_MS = 4000;
/** Menu, the cart (Order) and, on a phone, the orders already placed. */
type GuestTab = 'menu' | 'order' | 'orders';
const TOAST_STYLE: CSSProperties = {
  position: 'fixed',
  top: 'calc(env(safe-area-inset-top) + 4.75rem)',
  left: 0,
  right: 0,
  zIndex: 1000,
  display: 'flex',
  justifyContent: 'center',
  pointerEvents: 'none',
};
type ToastVariant = NonNullable<ComponentProps<typeof Toast>['variant']>;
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
  const [orderType, setOrderType] = useState<GuestOrderType>('DINE_IN');
  const [voucherCode, setVoucherCode] = useState('');
  // What the last action did ("Order #12 placed."), shown as a toast that goes away on its own.
  const [toast, setToast] = useState<{ message: string; variant: ToastVariant; at: number } | null>(
    null,
  );
  const notify = useCallback(
    (message: string, variant: ToastVariant = 'success') =>
      setToast({ message, variant, at: Date.now() }),
    [],
  );
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const [tab, setTab] = useState<GuestTab>('menu');
  // Phone drawer. Null until first used, so the Menu pill takes focus only after a close.
  const [drawerOpen, setDrawerOpen] = useState<boolean | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DishFilter>(NO_FILTER);
  const [activeSection, setActiveSection] = useState(0);
  const [openDish, setOpenDish] = useState<GuestMenuItem | null>(null);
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
  // The shop app's drawer gesture: swipe in from the left edge to open, left on the drawer to close.
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  useSidebarSwipe({
    enabled: !wide && !openDish,
    open: drawerOpen === true,
    onOpen: openDrawer,
    onClose: closeDrawer,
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

  // Also reads the menu again: `tableTaken` from before may be about the session that just ended.
  const forgetSession = useCallback(() => {
    clearSessionSecret(qrToken);
    setSecret(null);
    const queryKey = ['cafe-guest-menu', qrToken];
    queryClient.setQueryData<GuestMenu>(queryKey, (old) => old && { ...old, tableTaken: false });
    void queryClient.invalidateQueries({ queryKey });
  }, [qrToken, queryClient]);

  useEffect(() => {
    // 410: the cashier closed the session. Forget it; the next order opens a new one.
    if (orders.error instanceof GuestApiError && orders.error.status === 410) {
      forgetSession();
      notify('Your table session has ended. You can order again.', 'default');
    }
  }, [orders.error, forgetSession, notify]);

  const sections = menu.data?.sections ?? [];
  const available = filtersWorthShowing(sections.flatMap((section) => section.items));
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

  const orderInput = () => ({
    orderType,
    name: profile.name.trim(),
    phone: profile.phone.trim(),
    lines: Object.entries(cart)
      .filter(([, quantity]) => quantity > 0)
      .map(([sellableRef, quantity]) => ({ sellableRef, quantity })),
    ...(voucherCode ? { voucherCode } : {}),
  });

  const place = useMutation({
    mutationFn: async () => {
      const key = (attemptKey.current ??= crypto.randomUUID());
      const input = orderInput();
      if (!secret) return cafeGuestApi.firstOrder(qrToken, input, key);
      try {
        return await cafeGuestApi.reorder(secret, input, key);
      } catch (error) {
        if (!(error instanceof GuestApiError && error.status === 410)) throw error;
        // The cashier ended this session while the guest was choosing. The 410 came before any
        // order was made, so the same lines go in as the first order of a new session, under a
        // new key; otherwise the guest's order would vanish behind a "session ended" notice.
        forgetSession();
        return cafeGuestApi.firstOrder(qrToken, input, (attemptKey.current = crypto.randomUUID()));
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
      setVoucherCode('');
      setOrderType('DINE_IN');
      notify(`Order #${order.orderNo} placed.`);
      if (!wide) setTab('orders');
      window.scrollTo(0, 0);
      void queryClient.invalidateQueries({ queryKey: ['cafe-guest-orders'] });
    },
    onError: (error) => {
      notify(messageOf(error), 'error');
      if (error instanceof GuestApiError && error.status === 410) {
        forgetSession();
        attemptKey.current = null;
      }
    },
  });

  const claim = useMutation({
    mutationFn: (orderId: string) => cafeGuestApi.paidClaim(secret as string, orderId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cafe-guest-orders'] }),
    onError: () =>
      notify('We could not tell the cafe you paid. Check your connection and tap again.', 'error'),
  });

  if (menu.isPending) return <CenteredLoader />;
  if (!menu.data) {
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
  const chooseOrderType = (next: GuestOrderType) => {
    if (next === orderType) return;
    // A retry under the old key would hand back the order as it was first sent.
    attemptKey.current = null;
    setOrderType(next);
  };
  const jumpTo = (index: number) => {
    setTab('menu');
    setActiveSection(index);
    setScrollTarget(index);
    if (drawerOpen) setDrawerOpen(false);
  };
  const openTab = (next: GuestTab) => {
    setTab(next);
    window.scrollTo(0, 0);
  };
  const toggleBestseller = () => setFilter((f) => ({ ...f, bestseller: !f.bestseller }));
  // Newest first, so the order just placed sits at the top, under the toast.
  const placed = [...(orders.data ?? [])].sort((a, b) => b.orderNo - a.orderNo);
  const owing = placed.some((o) => o.balance > 0 && o.status !== 'REJECTED');
  // A Shop QR guest: their token, and the table once the staff give them one.
  const token = placed.find((o) => o.tokenNo)?.tokenNo ?? null;
  const latest = placed[0];
  const seatedAt =
    token && latest && !latest.tableName.startsWith('Token ') && latest.tableName !== 'No table'
      ? latest.tableName
      : null;
  const where = data.shopQr
    ? token
      ? `Token ${token} · ${seatedAt ? `Table ${seatedAt}` : 'Order at counter'}`
      : 'Order at counter'
    : `Ordering at ${data.tableName}`;

  const placedList = placed.length ? (
    <Stack gap="sm" as="section" aria-label="Your orders" className="guest-orders">
      {token ? (
        <Box className="guest-token" role="status" aria-label={`Your token ${token}`}>
          <Text as="span" className="guest-token-label">
            Your token
          </Text>
          <Text as="span" className="guest-token-no">
            {token}
          </Text>
          <Text as="span" variant="caption" color="secondary">
            {seatedAt
              ? `Your table: ${seatedAt}`
              : 'The staff call this number. Show it at the counter.'}
          </Text>
        </Box>
      ) : null}
      <Text as="h2" weight="semibold">
        Your orders
      </Text>
      {placed.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          menu={data}
          claiming={claim.isPending}
          onPaid={() => claim.mutate(order.id)}
        />
      ))}
    </Stack>
  ) : null;

  return (
    <>
      <AppShell
        mobileOpen={!wide && drawerOpen === true}
        onMobileClose={closeDrawer}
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
              onToggleBestseller={() => {
                toggleBestseller();
                setTab('menu');
              }}
              onClose={!wide && drawerOpen ? closeDrawer : undefined}
            />
          </Box>
        }
        header={
          <Box className={`${shellChrome.headerBar} guest-header`}>
            <ShopLogo url={data.logoUrl} shopName={data.shopName} />
            <Box flex="1" minWidth="0" className={shellChrome.headerTitle}>
              <Text as="h1" truncate variant="title" weight="semibold">
                {data.shopName}
              </Text>
              <Text as="p" truncate variant="caption" color="secondary">
                {where}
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
              value={tab === 'orders' ? 'order' : tab}
              onChange={openTab}
              options={[
                { value: 'menu', label: 'Menu' },
                { value: 'order', label: `Order · ${picked}` },
              ]}
            />
          </Box>

          {data.tableTaken && !secret ? (
            <Box mb="sm">
              <Alert variant="warning">This table is already taken. Please ask the staff.</Alert>
            </Box>
          ) : null}

          {tab === 'orders' && !wide ? (
            placed.length ? (
              placedList
            ) : (
              <Box as="section" aria-label="Your orders" className="guest-panel guest-orders-empty">
                <ReceiptText size={36} aria-hidden="true" />
                <Text weight="semibold">No orders yet</Text>
                <Text variant="caption" color="secondary" align="center">
                  Orders you place at this table show here, with what the kitchen is doing.
                </Text>
                <Button variant="outline" onClick={() => openTab('menu')}>
                  See the menu
                </Button>
              </Box>
            )
          ) : tab !== 'menu' ? (
            <OrderTab
              qrToken={qrToken}
              menu={data}
              cart={cart}
              onChange={setQuantity}
              profile={profile}
              onProfile={setProfile}
              orderType={orderType}
              onOrderType={chooseOrderType}
              placing={place.isPending}
              voucher={
                <VoucherField
                  qrToken={qrToken}
                  offers={data.offers ?? []}
                  code={voucherCode}
                  onCode={(next) => {
                    attemptKey.current = null;
                    place.reset();
                    setVoucherCode(next);
                  }}
                  input={orderInput()}
                  disabled={place.isPending}
                />
              }
              onPlace={() => place.mutate()}
              onShowMenu={() => openTab('menu')}
            >
              {wide ? placedList : null}
            </OrderTab>
          ) : (
            <Box as="section" aria-label="Menu" className="guest-panel guest-catalog">
              <Box className="guest-toolbar">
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
                <FoodFilter filter={filter} available={available} onChange={setFilter} />
                {wide ? null : (
                  <Box as="nav" aria-label="Jump to a section" className="guest-chips">
                    {data.sections.map((section, index) =>
                      counts[index] > 0 ? (
                        <Button
                          key={section.title}
                          size="sm"
                          variant="outline"
                          className="guest-chip"
                          aria-current={activeSection === index ? 'true' : undefined}
                          onClick={() => jumpTo(index)}
                        >
                          <Text as="span" className="guest-title">
                            {section.title}
                          </Text>
                        </Button>
                      ) : null,
                    )}
                  </Box>
                )}
              </Box>
              {/* Bestseller lives in the sidebar; a phone still shows that it is on. */}
              {!wide && filter.bestseller ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="guest-filter"
                  aria-pressed
                  aria-label="Show more than bestsellers"
                  onClick={toggleBestseller}
                >
                  Bestseller ×
                </Button>
              ) : null}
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
              {data.offers?.length ? (
                <Box as="ul" aria-label="Offers" className="guest-offers">
                  {data.offers.map((offer) => (
                    <Box as="li" key={offer.code} className="guest-offer">
                      <Box as="span" className="guest-offer-icon">
                        <BadgePercent size={18} aria-hidden="true" />
                      </Box>
                      <Box as="span" className="guest-offer-text">
                        <Text as="span" weight="semibold" className="guest-offer-title">
                          {offer.text}
                        </Text>
                        <Text as="span" className="guest-offer-code">
                          Use{' '}
                          <Text as="span" weight="bold" className="guest-offer-chip">
                            {offer.code}
                          </Text>{' '}
                          on your order
                        </Text>
                      </Box>
                    </Box>
                  ))}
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
                          onOpen={setOpenDish}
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

      {/* On the body, pinned by inline style, so it never lands at the foot of the page. */}
      {toast
        ? createPortal(
            <Box className="guest-toast" style={TOAST_STYLE}>
              <Toast
                key={toast.at}
                message={toast.message}
                variant={toast.variant}
                onClose={() => setToast(null)}
              />
            </Box>,
            document.body,
          )
        : null}

      {/* Phone: the sections button and the cart bar float over the menu, above the tab bar. */}
      {!wide && !drawerOpen && !openDish && tab === 'menu' ? (
        <Box className="guest-bottom">
          <Button
            size="lg"
            autoFocus={drawerOpen === false}
            aria-label="Menu sections"
            leftIcon={<Menu size={20} aria-hidden="true" />}
            className="guest-menu-pill"
            onClick={openDrawer}
          >
            Sections
          </Button>
          {picked > 0 ? (
            <Button size="lg" className="guest-cart-bar" onClick={() => openTab('order')}>
              <Text as="span" className="guest-cart-count">
                {`${picked} ${picked === 1 ? 'item' : 'items'} added`}
              </Text>
              <Inline as="span" gap="xs" align="center">
                View order
                <ChevronRight size={18} aria-hidden="true" />
              </Inline>
            </Button>
          ) : null}
        </Box>
      ) : null}

      {!wide && !drawerOpen && !openDish ? (
        <Box as="nav" aria-label="Pages" className="guest-nav-bar">
          {(
            [
              {
                id: 'menu',
                label: 'Menu',
                icon: UtensilsCrossed,
                name: 'Go to the menu',
                count: 0,
              },
              {
                id: 'order',
                label: 'Order',
                icon: ShoppingBag,
                name: `Your order, ${picked} ${picked === 1 ? 'item' : 'items'}`,
                count: picked,
              },
              {
                id: 'orders',
                label: 'Orders',
                icon: ReceiptText,
                name: `Your orders, ${placed.length} placed`,
                count: placed.length,
              },
            ] as const
          ).map((item) => {
            const Glyph = item.icon;
            return (
              <Button
                key={item.id}
                variant="ghost"
                className="guest-nav-tab"
                aria-label={item.name}
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => openTab(item.id)}
              >
                <Box as="span" className="guest-nav-icon">
                  <Glyph size={22} aria-hidden="true" />
                  {item.count > 0 ? (
                    <Text
                      as="span"
                      className={`guest-nav-badge${
                        item.id === 'orders' && owing ? ' guest-nav-badge-due' : ''
                      }`}
                    >
                      {item.count > 9 ? '9+' : item.count}
                    </Text>
                  ) : null}
                </Box>
                <Text as="span" className="guest-nav-label">
                  {item.label}
                </Text>
              </Button>
            );
          })}
        </Box>
      ) : null}

      {openDish ? (
        <DishSheet
          key={openDish.sellableRef}
          qrToken={qrToken}
          item={openDish}
          groups={groupsOf(openDish, data)}
          onAdd={(ref, quantity) => {
            setQuantity(ref, quantity);
            setOpenDish(null);
          }}
          onClose={() => setOpenDish(null)}
        />
      ) : null}
    </>
  );
}
