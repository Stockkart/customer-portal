/** @vitest-environment jsdom */
import { installMemoryLocalStorage } from '../testing/memoryStorage';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ThemeProvider } from '@inventory-platform/ui-kit';
import { TableOrderPage } from './TableOrderPage';
import { GuestApiError } from '../api/cafe-guest.api';
import type { GuestMenu, GuestOrder } from '../types/guest';

const api = vi.hoisted(() => ({
  menu: vi.fn(),
  firstOrder: vi.fn(),
  reorder: vi.fn(),
  orders: vi.fn(),
  paidClaim: vi.fn(),
  quote: vi.fn(),
  voucher: vi.fn(),
}));

vi.mock('../api/cafe-guest.api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/cafe-guest.api')>()),
  cafeGuestApi: api,
}));

const menu: GuestMenu = {
  shopName: 'Brew Co',
  tableName: 'Table 4',
  pricesIncludeGst: true,
  paymentTiming: 'PAY_FIRST',
  upiId: 'brew@upi',
  upiQrImageUrl: null,
  sections: [
    {
      title: 'Coffee',
      items: [
        { sellableRef: 'menu:latte', name: 'Latte', price: 120, portions: null, soldOut: false },
        {
          sellableRef: 'menu:mocha',
          name: 'Mocha',
          price: null,
          portions: [{ id: 'l', name: 'Large', price: 180 }],
          soldOut: false,
        },
        { sellableRef: 'menu:cake', name: 'Cake', price: 90, portions: null, soldOut: true },
      ],
    },
    {
      title: 'Snacks',
      items: [
        { sellableRef: 'menu:samosa', name: 'Samosa', price: 30, portions: null, soldOut: false },
      ],
    },
  ],
};

const order = (over: Partial<GuestOrder> = {}): GuestOrder => ({
  id: 'o1',
  orderNo: 12,
  tableName: 'Table 4',
  status: 'AWAITING_PAYMENT',
  lines: [{ name: 'Latte', quantity: 2, unitPrice: 120, lineTotal: 240, note: null }],
  amount: 240,
  paid: 0,
  balance: 240,
  payAmount: 240,
  soldOut: false,
  createdAt: '',
  groupSecret: 'secret-1',
  ...over,
});

function renderPage(path = '/t/tok1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/t/:qrToken" element={<TableOrderPage />} />
            <Route path="/:shop/:qrToken" element={<TableOrderPage />} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

const openOrderTab = () => fireEvent.click(screen.getByRole('button', { name: /^Order · / }));
// On a phone the placed orders have their own tab in the bottom bar.
const openOrdersTab = () =>
  fireEvent.click(screen.getByRole('button', { name: /^Your orders, \d+ placed$/ }));
const openSidebar = () => fireEvent.click(screen.getByRole('button', { name: 'Menu sections' }));
const swipe = (target: Element, from: number, to: number) => {
  fireEvent.touchStart(target, { touches: [{ clientX: from, clientY: 300 }] });
  fireEvent.touchEnd(target, { changedTouches: [{ clientX: to, clientY: 300 }] });
};
const filterBy = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Filter dishes' })).getByRole('button', { name }),
  );
const onlyBestsellers = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Bestseller', hidden: true }));

describe('TableOrderPage', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
    // jsdom has neither; the scrolling itself is the browser's.
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
    api.quote.mockResolvedValue({ name: '', unitPrice: 0, lineTotal: 0, extras: [] });
    api.menu.mockResolvedValue(menu);
    api.orders.mockResolvedValue([]);
    api.firstOrder.mockResolvedValue(order());
  });
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it('lets the customer apply an offer and sends the code with the order', async () => {
    api.menu.mockResolvedValue({ ...menu, offers: [{ code: 'DIWALI50', text: '₹50 off' }] });
    api.voucher.mockResolvedValue({ code: 'DIWALI50', discount: 50, amount: 70 });
    api.firstOrder.mockResolvedValue(order({ voucherCode: 'DIWALI50', voucherDiscount: 50 }));
    api.orders.mockResolvedValue([order({ voucherCode: 'DIWALI50', voucherDiscount: 50 })]);
    localStorage.setItem(
      'stockkart.cafe.guest',
      JSON.stringify({ name: 'Asha', phone: '9876543210' }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Add one Latte' }));
    openOrderTab();
    fireEvent.click(screen.getByRole('button', { name: 'Apply DIWALI50' }));

    expect(await screen.findByText('DIWALI50 applied: ₹50.00 off. You pay ₹70.00.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Place order/ }));
    await waitFor(() => expect(api.firstOrder).toHaveBeenCalled());
    expect(api.firstOrder.mock.calls[0][1].voucherCode).toBe('DIWALI50');
    expect(await screen.findByText('Voucher DIWALI50: ₹50.00 off')).toBeTruthy();
  });

  it('shows why a typed code was refused and lets it be removed', async () => {
    api.menu.mockResolvedValue(menu);
    api.voucher.mockRejectedValue(new GuestApiError('No voucher with this code', 400));
    localStorage.setItem(
      'stockkart.cafe.guest',
      JSON.stringify({ name: 'Asha', phone: '9876543210' }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Add one Latte' }));
    openOrderTab();
    fireEvent.change(screen.getByLabelText('Voucher code'), { target: { value: 'nope' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('No voucher with this code')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove voucher' }));
    expect(screen.queryByText('No voucher with this code')).toBeNull();
  });

  it('shows the menu with portions and sold-out items', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Brew Co' })).toBeTruthy();
    expect(screen.getByText('Mocha')).toBeTruthy();
    expect(screen.getByText('Large ₹180')).toBeTruthy();
    expect(screen.queryByText(/portions/)).toBeNull();
    expect(screen.getByText('Sold out')).toBeTruthy();
  });

  it('shows every section with its dishes, none folded away', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    expect(screen.getByText('Latte')).toBeTruthy();
    expect(screen.getByText('Samosa')).toBeTruthy();
  });

  it('places the first order with the picked refs, remembers the guest and keeps the session secret', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    fireEvent.click(screen.getByRole('button', { name: 'Add one Latte' }));
    fireEvent.click(screen.getByRole('button', { name: 'One more Latte' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add one Mocha · Large' }));
    openOrderTab();
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Asha' } });
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '9876543210' } });
    fireEvent.click(screen.getByRole('button', { name: /Place order/ }));

    await waitFor(() => expect(api.firstOrder).toHaveBeenCalledTimes(1));
    const [token, input, key] = api.firstOrder.mock.calls[0];
    expect(token).toBe('tok1');
    expect(input).toEqual({
      orderType: 'DINE_IN',
      name: 'Asha',
      phone: '9876543210',
      lines: [
        { sellableRef: 'menu:latte', quantity: 2 },
        { sellableRef: 'menu:mocha@l', quantity: 1 },
      ],
    });
    expect(typeof key).toBe('string');
    await waitFor(() =>
      expect(window.localStorage.getItem('stockkart.cafe.session.tok1')).toBe('secret-1'),
    );
    expect(JSON.parse(window.localStorage.getItem('stockkart.cafe.guest') ?? '{}')).toEqual({
      name: 'Asha',
      phone: '9876543210',
    });
  });

  it('keeps Place order off until a name and phone are given', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    fireEvent.click(screen.getByRole('button', { name: 'Add one Latte' }));
    openOrderTab();
    expect(
      (screen.getByRole('button', { name: /Place order/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('offers the way back to placed orders from the menu once the cart is empty', async () => {
    window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
    api.orders.mockResolvedValue([order()]);
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });

    fireEvent.click(await screen.findByRole('button', { name: 'Your orders, 1 placed' }));

    expect(await screen.findByRole('article', { name: 'Order 12' })).toBeTruthy();
    // The cart is its own tab: placed orders are not repeated under it on a phone.
    openOrderTab();
    expect(screen.queryByRole('article', { name: 'Order 12' })).toBeNull();
  });

  it('says so on the Orders tab before anything is placed', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    openOrdersTab();
    expect(screen.getByText('No orders yet')).toBeTruthy();
  });

  it('opens the orders after placing one', async () => {
    api.orders.mockResolvedValue([order()]);
    localStorage.setItem(
      'stockkart.cafe.guest',
      JSON.stringify({ name: 'Asha', phone: '9876543210' }),
    );
    api.firstOrder.mockResolvedValue(order());
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Add one Latte' }));
    openOrderTab();
    fireEvent.click(screen.getByRole('button', { name: /Place order/ }));
    expect(await screen.findByRole('article', { name: 'Order 12' })).toBeTruthy();
  });

  it('shows the server amounts, the UPI id and an I have paid button for an unpaid order', async () => {
    window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
    api.orders.mockResolvedValue([order()]);
    api.paidClaim.mockResolvedValue(order({ status: 'CUSTOMER_SAYS_PAID' }));
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    expect(screen.queryByRole('region', { name: 'Your orders' })).toBeNull();
    openOrdersTab();
    expect(await screen.findByText('Total ₹240.00')).toBeTruthy();
    expect(screen.getByText('Pay ₹240.00 for this order')).toBeTruthy();
    expect(screen.queryByText(/Collect/)).toBeNull();
    expect(screen.getByText('Pay by UPI to')).toBeTruthy();
    expect(screen.getByText('brew@upi')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'I have paid' }));
    await waitFor(() => expect(api.paidClaim).toHaveBeenCalledWith('secret-1', 'o1'));
  });

  it('says so when I have paid fails, instead of failing silently', async () => {
    window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
    api.orders.mockResolvedValue([order()]);
    api.paidClaim.mockRejectedValue(new Error('offline'));
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    openOrdersTab();
    fireEvent.click(await screen.findByRole('button', { name: 'I have paid' }));
    expect(await screen.findByText(/could not tell the cafe you paid/)).toBeTruthy();
  });

  it('makes the quantity buttons touch size', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    fireEvent.click(screen.getByRole('button', { name: 'Add one Latte' }));
    expect(screen.getByRole('button', { name: 'Remove one Latte' }).className).toMatch(/size-lg/);
    expect(screen.getByRole('button', { name: 'One more Latte' }).className).toMatch(/size-lg/);
  });

  it('drops the session secret when the cashier has closed the session', async () => {
    window.localStorage.setItem('stockkart.cafe.session.tok1', 'old');
    api.orders.mockRejectedValue(new GuestApiError('Session closed', 410));
    renderPage();
    expect(
      await screen.findByText('Your table session has ended. You can order again.'),
    ).toBeTruthy();
    expect(window.localStorage.getItem('stockkart.cafe.session.tok1')).toBeNull();
  });

  it('places the order as a new session when the old one was closed after the guest chose', async () => {
    window.localStorage.setItem('stockkart.cafe.session.tok1', 'old');
    window.localStorage.setItem(
      'stockkart.cafe.guest',
      JSON.stringify({ name: 'Asha', phone: '9876543210' }),
    );
    api.orders.mockResolvedValue([]);
    api.reorder.mockRejectedValue(new GuestApiError('Session closed', 410));
    api.firstOrder.mockResolvedValue(order({ groupSecret: 'secret-2' }));
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    fireEvent.click(screen.getByRole('button', { name: 'Add one Latte' }));
    openOrderTab();
    fireEvent.click(screen.getByRole('button', { name: /Place order/ }));

    await waitFor(() => expect(api.firstOrder).toHaveBeenCalledTimes(1));
    const [token, input, key] = api.firstOrder.mock.calls[0];
    expect(token).toBe('tok1');
    expect(input.lines).toEqual([{ sellableRef: 'menu:latte', quantity: 1 }]);
    expect(key).not.toBe(api.reorder.mock.calls[0][2]);
    await waitFor(() =>
      expect(window.localStorage.getItem('stockkart.cafe.session.tok1')).toBe('secret-2'),
    );
    expect(await screen.findByText('Order #12 placed.')).toBeTruthy();
  });

  it('keeps the new key when the re-placed order gets no answer, so a retry is not a second order', async () => {
    window.localStorage.setItem('stockkart.cafe.session.tok1', 'old');
    window.localStorage.setItem(
      'stockkart.cafe.guest',
      JSON.stringify({ name: 'Asha', phone: '9876543210' }),
    );
    api.reorder.mockRejectedValue(new GuestApiError('Session closed', 410));
    api.firstOrder.mockRejectedValueOnce(new GuestApiError('Could not reach the cafe.', 0));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Add one Latte' }));
    openOrderTab();
    fireEvent.click(screen.getByRole('button', { name: /Place order/ }));
    await screen.findByText('Could not reach the cafe.');
    fireEvent.click(screen.getByRole('button', { name: /Place order/ }));

    await waitFor(() => expect(api.firstOrder).toHaveBeenCalledTimes(2));
    expect(api.firstOrder.mock.calls[1][2]).toBe(api.firstOrder.mock.calls[0][2]);
  });

  describe('dine in or take away', () => {
    const choice = (name: string) =>
      within(screen.getByRole('group', { name: 'Dine in or take away' })).getByRole('button', {
        name,
      });
    const placeOrder = () => fireEvent.click(screen.getByRole('button', { name: /Place order/ }));
    const pickALatte = async () => {
      window.localStorage.setItem(
        'stockkart.cafe.guest',
        JSON.stringify({ name: 'Asha', phone: '9876543210' }),
      );
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      fireEvent.click(screen.getByRole('button', { name: 'Add one Latte' }));
      openOrderTab();
    };

    it('is dine in unless the guest says otherwise', async () => {
      await pickALatte();
      expect(choice('Dine in').getAttribute('aria-pressed')).toBe('true');
      placeOrder();
      await waitFor(() => expect(api.firstOrder).toHaveBeenCalledTimes(1));
      expect(api.firstOrder.mock.calls[0][1].orderType).toBe('DINE_IN');
    });

    it('sends take away, and the next order starts at dine in again', async () => {
      await pickALatte();
      fireEvent.click(choice('Take away'));
      placeOrder();
      await screen.findByText('Order #12 placed.');
      expect(api.firstOrder.mock.calls[0][1].orderType).toBe('TAKE_AWAY');
      fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
      fireEvent.click(screen.getByRole('button', { name: 'Add one Latte' }));
      openOrderTab();
      expect(choice('Dine in').getAttribute('aria-pressed')).toBe('true');
    });

    it('sends the choice in an open session, and again when that session had ended', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'old');
      api.reorder.mockRejectedValue(new GuestApiError('Session closed', 410));
      await pickALatte();
      fireEvent.click(choice('Take away'));
      placeOrder();
      await waitFor(() => expect(api.firstOrder).toHaveBeenCalledTimes(1));
      expect(api.reorder.mock.calls[0][1].orderType).toBe('TAKE_AWAY');
      expect(api.firstOrder.mock.calls[0][1].orderType).toBe('TAKE_AWAY');
    });

    it('retries under the same key, but a changed choice is a new attempt', async () => {
      api.firstOrder.mockRejectedValue(new GuestApiError('Could not reach the cafe.', 0));
      await pickALatte();
      const failedTimes = (n: number) =>
        waitFor(() => {
          expect(api.firstOrder).toHaveBeenCalledTimes(n);
          expect(choice('Take away').hasAttribute('disabled')).toBe(false);
        });
      placeOrder();
      await failedTimes(1);
      placeOrder();
      await failedTimes(2);
      fireEvent.click(choice('Take away'));
      placeOrder();
      await failedTimes(3);
      const keys = api.firstOrder.mock.calls.map((call) => call[2]);
      expect(keys[1]).toBe(keys[0]);
      expect(keys[2]).not.toBe(keys[0]);
    });

    it('tapping the choice already made keeps the attempt, so a retry is not a second order', async () => {
      api.firstOrder.mockRejectedValue(new GuestApiError('Could not reach the cafe.', 0));
      await pickALatte();
      placeOrder();
      await waitFor(() => expect(api.firstOrder).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(choice('Dine in').hasAttribute('disabled')).toBe(false));
      fireEvent.click(choice('Dine in'));
      placeOrder();
      await waitFor(() => expect(api.firstOrder).toHaveBeenCalledTimes(2));
      expect(api.firstOrder.mock.calls[1][2]).toBe(api.firstOrder.mock.calls[0][2]);
    });

    it('cannot be changed while the order is being placed', async () => {
      api.firstOrder.mockReturnValue(new Promise(() => undefined));
      await pickALatte();
      placeOrder();
      await waitFor(() => expect(choice('Take away').hasAttribute('disabled')).toBe(true));
      expect(choice('Dine in').hasAttribute('disabled')).toBe(true);
    });
  });

  it('opens the table from a link with the shop name in it, by the token alone', async () => {
    renderPage('/brew-co/tok1');
    expect(await screen.findByRole('heading', { name: 'Brew Co' })).toBeTruthy();
    expect(api.menu).toHaveBeenCalledWith('tok1');
  });

  it('opens the same table whatever name is in front of the token', async () => {
    renderPage('/some-old-name/tok1');
    expect(await screen.findByRole('heading', { name: 'Brew Co' })).toBeTruthy();
    expect(api.menu).toHaveBeenCalledWith('tok1');
  });

  it('searches the menu: matching dishes in every section, or a note when none match', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    fireEvent.change(screen.getByLabelText('Search the menu'), { target: { value: 'sam' } });
    expect(screen.getByText('Samosa')).toBeTruthy();
    expect(screen.queryByText('Latte')).toBeNull();
    fireEvent.change(screen.getByLabelText('Search the menu'), { target: { value: 'zzz' } });
    expect(screen.getByText('Nothing on the menu matches "zzz".')).toBeTruthy();
    expect(screen.queryByText('Samosa')).toBeNull();
  });

  describe('sidebar', () => {
    it('is out of reach on a phone until its button is tapped, and closes with Escape', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      const rail = document.querySelector('.guest-rail') as HTMLElement;
      expect(rail.className).toContain('guest-rail-closed');

      openSidebar();
      expect(rail.className).not.toContain('guest-rail-closed');
      expect(screen.queryByRole('button', { name: 'Menu sections' })).toBeNull();

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(rail.className).toContain('guest-rail-closed');
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Menu sections' }));
    });

    it('lists the sections with their dish counts, and jumps to the one picked', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openSidebar();
      const sections = screen.getByRole('navigation', { name: 'Menu sections' });
      expect(sections.textContent).toBe('Coffee3Snacks1');

      fireEvent.click(within(sections).getByRole('button', { name: /Snacks/ }));

      expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
      expect(
        within(sections)
          .getByRole('button', { name: /Snacks/ })
          .getAttribute('aria-current'),
      ).toBe('true');
      expect(screen.getByRole('button', { name: 'Menu sections' })).toBeTruthy();
    });

    it('swipes open from the left edge and closed with a swipe left on it', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      const rail = document.querySelector('.guest-rail') as HTMLElement;

      swipe(document.body, 200, 320);
      expect(rail.className).toContain('guest-rail-closed');
      swipe(document.body, 5, 120);
      expect(rail.className).not.toContain('guest-rail-closed');
      swipe(rail, 200, 60);
      expect(rail.className).toContain('guest-rail-closed');
    });

    it('closes with a tap on the backdrop', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openSidebar();
      fireEvent.click(document.querySelector('[data-sk-sidebar][aria-hidden]') as HTMLElement);
      expect(screen.getByRole('button', { name: 'Menu sections' })).toBeTruthy();
    });

    it('keeps the Menu pill off an open dish and the Order tab', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      fireEvent.click(screen.getByRole('button', { name: 'View Latte' }));
      expect(screen.queryByRole('button', { name: 'Menu sections' })).toBeNull();
      swipe(document.body, 5, 120);
      expect(document.querySelector('.guest-rail-closed')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
      expect(screen.getByRole('button', { name: 'Menu sections' })).toBeTruthy();
      openOrderTab();
      expect(screen.queryByRole('button', { name: 'Menu sections' })).toBeNull();
    });

    it('brings the guest back from the Order tab to the section picked', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openOrderTab();
      expect(screen.queryByText('Samosa')).toBeNull();

      swipe(document.body, 5, 120);
      fireEvent.click(screen.getByRole('button', { name: /^Snacks/ }));

      expect(screen.getByText('Samosa')).toBeTruthy();
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    });

    it('searching narrows the sections to the ones with a match', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openSidebar();
      fireEvent.change(screen.getByLabelText('Find a dish'), { target: { value: 'sam' } });
      expect(screen.getByRole('navigation', { name: 'Menu sections' }).textContent).toBe('Snacks1');
    });
  });

  describe('Order tab', () => {
    it('says so when nothing is picked, and leads back to the menu', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openOrderTab();
      expect(screen.getByText(/Nothing picked yet/)).toBeTruthy();
      expect(screen.queryByRole('button', { name: /Place order/ })).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'See the menu' }));
      expect(screen.getByText('Latte')).toBeTruthy();
    });

    it('counts what is picked on the tab and keeps it while switching tabs', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      fireEvent.click(screen.getByRole('button', { name: 'Add one Latte' }));
      fireEvent.click(screen.getByRole('button', { name: 'Add one Samosa' }));
      fireEvent.click(screen.getByRole('button', { name: 'Order · 2' }));
      fireEvent.click(screen.getByRole('button', { name: 'Remove one Samosa' }));
      expect(screen.queryByText('Samosa')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
      expect(screen.getByRole('button', { name: 'Order · 1' })).toBeTruthy();
      expect(screen.getByLabelText('Latte quantity').textContent).toBe('1');
    });
  });

  it('picks the portion of a dish in its sheet', async () => {
    api.menu.mockResolvedValue({
      ...menu,
      sections: [
        {
          title: 'Chaap',
          items: [
            {
              sellableRef: 'menu:chaap',
              name: 'Malai Chaap',
              price: null,
              portions: [
                { id: 'half', name: 'Half', price: 130 },
                { id: 'full', name: 'Full', price: 210 },
              ],
              soldOut: false,
            },
          ],
        },
      ],
    });
    renderPage();
    await screen.findByText('Half ₹130 · Full ₹210');
    expect(screen.getByText('2 portions')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add Malai Chaap' }));
    fireEvent.click(screen.getByRole('radio', { name: /Full/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Add item/ }));
    expect(screen.getByLabelText('Malai Chaap quantity').textContent).toBe('1');
    openOrderTab();
    expect(screen.getByText('Malai Chaap · Full')).toBeTruthy();
  });

  it("shows a dish's description only once the dish is opened", async () => {
    const [coffee] = menu.sections;
    api.menu.mockResolvedValue({
      ...menu,
      sections: [
        { ...coffee, items: [{ ...coffee.items[0], description: 'Two shots, steamed milk' }] },
      ],
    });
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    expect(screen.queryByText('Two shots, steamed milk')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'View Latte' }));
    expect(screen.getByText('Two shots, steamed milk')).toBeTruthy();
  });

  describe('extras', () => {
    const pizzaMenu: GuestMenu = {
      ...menu,
      sections: [
        {
          title: 'Pizza',
          items: [
            {
              sellableRef: 'menu:pizza',
              name: 'Farmhouse Pizza',
              price: 250,
              portions: null,
              soldOut: false,
              extraGroupIds: ['crust', 'top'],
            },
          ],
        },
      ],
      extraGroups: [
        {
          id: 'crust',
          name: 'Choose your crust',
          required: true,
          min: 1,
          max: 1,
          options: [{ id: 'thin', name: 'Thin crust', price: 0, foodType: null, available: true }],
        },
        {
          id: 'top',
          name: 'Add toppings',
          required: false,
          min: 0,
          max: 3,
          options: [{ id: 'paneer', name: 'Paneer', price: 40, foodType: 'VEG', available: true }],
        },
      ],
    };

    it('dishWithGroupsOpensTheSheet', async () => {
      api.menu.mockResolvedValue(pizzaMenu);
      api.quote.mockResolvedValue({
        name: 'Farmhouse Pizza',
        unitPrice: 290,
        lineTotal: 290,
        extras: [],
      });
      renderPage();
      await screen.findByText('Farmhouse Pizza');

      fireEvent.click(screen.getByRole('button', { name: 'Add Farmhouse Pizza' }));

      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(screen.getByText('Choose your crust')).toBeTruthy();
      fireEvent.click(screen.getByRole('radio', { name: /Thin crust/ }));
      fireEvent.click(screen.getByRole('checkbox', { name: /Paneer/ }));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: /^Add item/ })).toHaveTextContent('₹290'),
      );
      fireEvent.click(screen.getByRole('button', { name: /^Add item/ }));

      expect(screen.queryByText('Choose your crust')).toBeNull();
      expect(screen.getByLabelText('Farmhouse Pizza quantity').textContent).toBe('1');
    });

    it('minusOnADishWithExtrasOpensTheOrderTab', async () => {
      api.menu.mockResolvedValue(pizzaMenu);
      api.quote.mockResolvedValue({
        name: 'Farmhouse Pizza',
        unitPrice: 250,
        lineTotal: 250,
        extras: [],
      });
      renderPage();
      await screen.findByText('Farmhouse Pizza');
      fireEvent.click(screen.getByRole('button', { name: 'Add Farmhouse Pizza' }));
      fireEvent.click(screen.getByRole('radio', { name: /Thin crust/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Add item/ }));

      fireEvent.click(screen.getByRole('button', { name: 'Change Farmhouse Pizza' }));

      expect(screen.getByText('Current order')).toBeTruthy();
      expect(screen.queryByText('Choose your crust')).toBeNull();
    });

    it('aRequiredGroupWithTooFewOptionsLeftShowsNoAdd', async () => {
      // Even if an older API does not mark it, a dish that cannot be completed shows Sold out.
      api.menu.mockResolvedValue({
        ...pizzaMenu,
        extraGroups: [
          {
            id: 'crust',
            name: 'Choose your crust',
            required: true,
            min: 2,
            max: 2,
            options: [
              { id: 'thin', name: 'Thin crust', price: 0, foodType: null, available: true },
              { id: 'pan', name: 'Pan crust', price: 0, foodType: null, available: false },
            ],
          },
        ],
      });
      renderPage();
      await screen.findByText('Farmhouse Pizza');

      expect(screen.getByText('Sold out')).toBeTruthy();
      expect(screen.queryByRole('button', { name: /Add Farmhouse Pizza/ })).toBeNull();
    });

    it('cartLineAndOrderCardListExtras', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
      api.menu.mockResolvedValue(pizzaMenu);
      api.quote.mockResolvedValue({
        name: 'Farmhouse Pizza',
        unitPrice: 290,
        lineTotal: 290,
        extras: [],
      });
      api.orders.mockResolvedValue([
        order({
          lines: [
            {
              name: 'Farmhouse Pizza',
              quantity: 1,
              unitPrice: 290,
              lineTotal: 290,
              note: null,
              extras: [
                { name: 'Thin crust', price: 0 },
                { name: 'Paneer', price: 40 },
              ],
            },
          ],
        }),
      ]);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openOrdersTab();
      const card = await screen.findByRole('article', { name: 'Order 12' });
      expect(within(card).getByText('Thin crust, Paneer')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
      fireEvent.click(screen.getByRole('button', { name: 'Add Farmhouse Pizza' }));
      fireEvent.click(screen.getByRole('radio', { name: /Thin crust/ }));
      fireEvent.click(screen.getByRole('checkbox', { name: /Paneer/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Add item/ }));
      openOrderTab();

      const review = screen.getByRole('region', { name: 'Current order' });
      expect(within(review).getByText('Farmhouse Pizza')).toBeTruthy();
      expect(within(review).getByText('Thin crust, Paneer')).toBeTruthy();
    });
  });

  it('switches between light and dark from the header', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Brew Co' });
    const before = screen.getByRole('button', { name: /Switch to (light|dark) theme/ });
    const label = before.getAttribute('aria-label');
    fireEvent.click(before);
    expect(
      screen
        .getByRole('button', { name: /Switch to (light|dark) theme/ })
        .getAttribute('aria-label'),
    ).not.toBe(label);
  });

  it('says so when the table is not taking orders', async () => {
    api.menu.mockRejectedValue(new GuestApiError('Not found', 404));
    renderPage();
    expect(await screen.findByText(/not taking orders/)).toBeTruthy();
  });

  describe('a table that is already taken', () => {
    const TAKEN = 'This table is already taken. Please ask the staff.';
    const taken = { ...menu, tableTaken: true };
    const pickALatte = async () => {
      window.localStorage.setItem(
        'stockkart.cafe.guest',
        JSON.stringify({ name: 'Asha', phone: '9876543210' }),
      );
      renderPage();
      fireEvent.click(await screen.findByRole('button', { name: 'Add one Latte' }));
      openOrderTab();
    };
    const placeOrder = () => fireEvent.click(screen.getByRole('button', { name: /Place order/ }));

    it('says so up front to a phone with no session, and still lets it order', async () => {
      api.menu.mockResolvedValue(taken);
      await pickALatte();
      expect(screen.getByText(TAKEN)).toBeTruthy();
      placeOrder();
      await screen.findByText('Order #12 placed.');
      expect(screen.queryByText(TAKEN)).toBeNull();
    });

    it('says nothing to a phone that has a session', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
      api.menu.mockResolvedValue(taken);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      expect(screen.queryByText(TAKEN)).toBeNull();
    });

    it("shows the API's refusal and keeps the cart", async () => {
      api.firstOrder.mockRejectedValue(new GuestApiError(TAKEN, 409));
      await pickALatte();
      placeOrder();
      expect(await screen.findByText(TAKEN)).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Place order · 1 item' })).toBeTruthy();
    });

    it('forgets an ended session when the new one is then refused', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'old');
      api.reorder.mockRejectedValue(new GuestApiError('Session closed', 410));
      api.firstOrder.mockRejectedValue(new GuestApiError(TAKEN, 409));
      await pickALatte();
      placeOrder();
      expect(await screen.findByText(TAKEN)).toBeTruthy();
      placeOrder();
      await waitFor(() => expect(api.firstOrder).toHaveBeenCalledTimes(2));
      expect(api.reorder).toHaveBeenCalledTimes(1);
    });

    describe('when the session ends', () => {
      beforeEach(() => {
        window.localStorage.setItem('stockkart.cafe.session.tok1', 'old');
        api.orders.mockRejectedValue(new GuestApiError('Session closed', 410));
      });

      it('reads the menu again and drops a taken answer from before', async () => {
        api.menu.mockResolvedValueOnce(taken);
        renderPage();
        await screen.findByText(/session has ended/);
        await waitFor(() => expect(api.menu).toHaveBeenCalledTimes(2));
        expect(screen.queryByText(TAKEN)).toBeNull();
      });

      it('says the table is taken when the new read says so', async () => {
        api.menu.mockResolvedValueOnce(menu).mockResolvedValue(taken);
        renderPage();
        expect(await screen.findByText(TAKEN)).toBeTruthy();
      });

      it('keeps the menu, without the old notice, when the new read fails', async () => {
        api.menu
          .mockResolvedValueOnce(taken)
          .mockRejectedValue(new GuestApiError('Could not reach the cafe.', 0));
        renderPage();
        await screen.findByText(/session has ended/);
        await waitFor(() => expect(api.menu).toHaveBeenCalledTimes(2));
        // Let the failed read reach the page.
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(screen.getByText('Latte')).toBeTruthy();
        expect(screen.queryByText(/not taking orders/)).toBeNull();
        expect(screen.queryByText(TAKEN)).toBeNull();
      });
    });
  });

  describe('filters', () => {
    const marked: GuestMenu = {
      ...menu,
      sections: [
        {
          title: 'Snacks',
          items: [
            {
              sellableRef: 'menu:aloo',
              name: 'Aloo Tikki',
              price: 50,
              portions: null,
              soldOut: false,
              foodType: 'VEG',
              bestseller: true,
            },
            {
              sellableRef: 'menu:chilli',
              name: 'Chilli Chicken',
              price: 150,
              portions: null,
              soldOut: false,
              foodType: 'NON_VEG',
            },
            {
              sellableRef: 'menu:omelette',
              name: 'Omelette',
              price: 60,
              portions: null,
              soldOut: false,
              foodType: 'EGG',
            },
            { sellableRef: 'menu:tea', name: 'Tea', price: 20, portions: null, soldOut: false },
          ],
        },
      ],
    };

    it('vegFilterHidesNonVegAndUnmarked', async () => {
      api.menu.mockResolvedValue(marked);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });

      filterBy('Veg');

      expect(screen.getByText('Aloo Tikki')).toBeTruthy();
      expect(screen.queryByText('Chilli Chicken')).toBeNull();
      expect(screen.queryByText('Omelette')).toBeNull();
      expect(screen.queryByText('Tea')).toBeNull();
    });

    it('nonVegShowsEggToo', async () => {
      api.menu.mockResolvedValue(marked);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });

      filterBy('Non-veg');

      expect(screen.getByText('Chilli Chicken')).toBeTruthy();
      expect(screen.getByText('Omelette')).toBeTruthy();
      expect(screen.queryByText('Aloo Tikki')).toBeNull();
    });

    it('filtersAndSearchCombine', async () => {
      api.menu.mockResolvedValue(marked);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });

      filterBy('Non-veg');
      fireEvent.change(screen.getByLabelText('Search the menu'), { target: { value: 'omel' } });

      expect(screen.getByText('Omelette')).toBeTruthy();
      expect(screen.queryByText('Chilli Chicken')).toBeNull();
    });

    it('saysSoWhenNothingMatchesTheFilters', async () => {
      api.menu.mockResolvedValue({
        ...marked,
        sections: [{ title: 'Snacks', items: marked.sections[0].items.slice(0, 2) }],
      });
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });

      filterBy('Non-veg');
      onlyBestsellers();

      expect(screen.getByText('No dishes match these filters.')).toBeTruthy();
    });

    it('noChipsWhileNoDishIsMarked', async () => {
      api.menu.mockResolvedValue(menu);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });

      expect(screen.queryByRole('group', { name: 'Filter dishes' })).toBeNull();
    });

    it('onlyChipsWithADishBehindThemShow', async () => {
      api.menu.mockResolvedValue({
        ...marked,
        sections: [{ title: 'Snacks', items: [marked.sections[0].items[1]] }],
      });
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });

      expect(screen.getByRole('button', { name: 'Non-veg' })).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Veg' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Bestseller', hidden: true })).toBeNull();
    });

    it('theFilterStaysOnAcrossTabsAndAllTurnsItOff', async () => {
      api.menu.mockResolvedValue(marked);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });

      filterBy('Veg');
      openOrderTab();
      fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
      expect(screen.queryByText('Chilli Chicken')).toBeNull();

      filterBy('All');
      expect(screen.getByText('Chilli Chicken')).toBeTruthy();
    });

    it('bestsellersOnlyShowsOverTheMenuAndCanBeTakenOffThere', async () => {
      api.menu.mockResolvedValue(marked);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });

      onlyBestsellers();
      expect(screen.queryByText('Tea')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Show more than bestsellers' }));
      expect(screen.getByText('Tea')).toBeTruthy();
    });
  });

  describe('Shop QR (no table)', () => {
    it('says Order at counter instead of a table', async () => {
      api.menu.mockResolvedValue({ ...menu, tableName: 'Shop QR', shopQr: true });
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      expect(screen.getAllByText('Order at counter').length).toBeGreaterThan(0);
      expect(screen.queryByText(/Ordering at/)).toBeNull();
    });

    it('shows the token big on Orders, then the table once the staff give one', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
      api.menu.mockResolvedValue({ ...menu, tableName: 'Shop QR', shopQr: true });
      api.orders.mockResolvedValue([order({ tokenNo: '12', tableName: 'Token 12' })]);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      expect(await screen.findByText('Token 12 · Order at counter')).toBeTruthy();
      openOrdersTab();
      expect(screen.getByRole('status', { name: 'Your token 12' })).toBeTruthy();
      expect(screen.getByText(/Show it at the counter/)).toBeTruthy();
    });

    it('names the table the staff assigned', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
      api.menu.mockResolvedValue({ ...menu, tableName: 'Shop QR', shopQr: true });
      api.orders.mockResolvedValue([order({ tokenNo: '12', tableName: 'T5' })]);
      renderPage();
      expect(await screen.findByText('Token 12 · Table T5')).toBeTruthy();
      openOrdersTab();
      expect(screen.getByText('Your table: T5')).toBeTruthy();
    });

    it('shows no token at a table', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
      api.orders.mockResolvedValue([order()]);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openOrdersTab();
      expect(screen.queryByRole('status', { name: /Your token/ })).toBeNull();
    });
  });

  describe('shop logo', () => {
    it('shows the shop logo beside the name when the shop has one', async () => {
      api.menu.mockResolvedValue({
        ...menu,
        logoUrl: '/api/public/cafe/t/tok1/photos/dish-logo.png',
      });
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      const logos = screen.getAllByRole('img', { name: 'Brew Co logo' });
      expect(logos.length).toBeGreaterThan(0);
      expect(logos[0].getAttribute('src')).toContain(
        '/api/public/cafe/t/tok1/photos/dish-logo.png',
      );
    });

    it('draws no logo without one, and none once it fails to load', async () => {
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      expect(screen.queryByRole('img', { name: 'Brew Co logo' })).toBeNull();
    });

    it('drops a logo that does not load', async () => {
      api.menu.mockResolvedValue({
        ...menu,
        logoUrl: '/api/public/cafe/t/tok1/photos/dish-logo.png',
      });
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      screen.getAllByRole('img', { name: 'Brew Co logo' }).forEach((img) => fireEvent.error(img));
      await waitFor(() => expect(screen.queryByRole('img', { name: 'Brew Co logo' })).toBeNull());
    });
  });

  describe('pay any time', () => {
    it('lets the guest say they paid before the food is sent', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
      api.menu.mockResolvedValue({ ...menu, paymentTiming: 'PAY_ANY' });
      api.orders.mockResolvedValue([order({ status: 'READY' })]);
      api.paidClaim.mockResolvedValue(order({ status: 'CUSTOMER_SAYS_PAID' }));
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openOrdersTab();
      fireEvent.click(await screen.findByRole('button', { name: 'I have paid' }));
      await waitFor(() => expect(api.paidClaim).toHaveBeenCalledWith('secret-1', 'o1'));
    });

    it('offers no I have paid on an unsent order when the shop pays after eating', async () => {
      window.localStorage.setItem('stockkart.cafe.session.tok1', 'secret-1');
      api.orders.mockResolvedValue([order({ status: 'READY' })]);
      renderPage();
      await screen.findByRole('heading', { name: 'Brew Co' });
      openOrdersTab();
      await screen.findByRole('article', { name: 'Order 12' });
      expect(screen.queryByRole('button', { name: 'I have paid' })).toBeNull();
    });
  });
});
