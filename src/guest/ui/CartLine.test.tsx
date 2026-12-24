import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GuestApiError } from '../api/cafe-guest.api';
import { CartLine } from './CartLine';

const api = vi.hoisted(() => ({ quote: vi.fn() }));

vi.mock('../api/cafe-guest.api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/cafe-guest.api')>()),
  cafeGuestApi: api,
}));

function show(quantity = 2) {
  const onChange = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const line = (q: number) => (
    <QueryClientProvider client={client}>
      <CartLine
        qrToken="tok"
        sellableRef="menu:dal@~spice=mild"
        quantity={q}
        label="Dal Makhani"
        extras={['Mild', 'Extra butter']}
        onChange={onChange}
      />
    </QueryClientProvider>
  );
  const { rerender } = render(line(quantity));
  return { onChange, setQuantity: (q: number) => rerender(line(q)) };
}

describe('CartLine', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('listsTheExtrasAndShowsTheApisTotal', async () => {
    api.quote.mockResolvedValue({ name: '', unitPrice: 1, lineTotal: 777.5, extras: [] });
    show();

    expect(screen.getByText('Mild, Extra butter')).toBeTruthy();
    expect(await screen.findByText('₹777.50')).toBeTruthy();
    expect(api.quote).toHaveBeenCalledWith('tok', 'menu:dal@~spice=mild', 2);
  });

  it('hidesAnOldTotalUntilTheNewQuantityIsPriced', async () => {
    api.quote.mockImplementation(async (_t: string, _r: string, q: number) => ({
      name: '',
      unitPrice: 1,
      lineTotal: q === 2 ? 100 : 333,
      extras: [],
    }));
    const { setQuantity } = show();
    await screen.findByText('₹100.00');

    setQuantity(3);

    expect(screen.queryByText('₹100.00')).toBeNull();
    expect(await screen.findByText('₹333.00')).toBeTruthy();
  });

  it('staysUsableWithNoTotalWhenTheQuoteFails', async () => {
    api.quote.mockRejectedValue(new GuestApiError('Too many requests', 429));
    const { onChange } = show();
    await waitFor(() => expect(api.quote).toHaveBeenCalled());

    expect(screen.queryByText(/₹/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Remove one Dal Makhani' }));
    expect(onChange).toHaveBeenCalledWith(-1);
  });
});
