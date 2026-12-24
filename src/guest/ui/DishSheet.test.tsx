import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@inventory-platform/ui-kit';
import { GuestApiError } from '../api/cafe-guest.api';
import type { GuestExtraGroup, GuestMenuItem, GuestQuote } from '../types/guest';
import { DishSheet } from './DishSheet';

const api = vi.hoisted(() => ({ quote: vi.fn() }));

vi.mock('../api/cafe-guest.api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/cafe-guest.api')>()),
  cafeGuestApi: api,
}));

const pizza: GuestMenuItem = {
  sellableRef: 'menu:pizza',
  name: 'Farmhouse Pizza',
  price: 250,
  portions: null,
  soldOut: false,
  description: 'Onion, capsicum, tomato',
  extraGroupIds: ['crust', 'top'],
};

const crust: GuestExtraGroup = {
  id: 'crust',
  name: 'Choose your crust',
  required: true,
  min: 1,
  max: 1,
  options: [
    { id: 'thin', name: 'Thin crust', price: 0, foodType: null, available: true },
    { id: 'pan', name: 'Pan crust', price: 30, foodType: null, available: true },
  ],
};

const toppings: GuestExtraGroup = {
  id: 'top',
  name: 'Add toppings',
  required: false,
  min: 0,
  max: 3,
  options: [
    { id: 'paneer', name: 'Paneer', price: 40, foodType: 'VEG', available: true },
    { id: 'olives', name: 'Olives', price: 30, foodType: 'VEG', available: true },
    { id: 'corn', name: 'Corn', price: 20, foodType: 'VEG', available: true },
    { id: 'egg', name: 'Egg', price: 25, foodType: 'EGG', available: true },
    { id: 'chicken', name: 'Chicken', price: 60, foodType: 'NON_VEG', available: true },
    { id: 'jalapeno', name: 'Jalapeno', price: 20, foodType: 'VEG', available: true },
  ],
};

const quote = (lineTotal: number): GuestQuote => ({
  name: 'Farmhouse Pizza',
  unitPrice: lineTotal,
  lineTotal,
  extras: [],
});

function show(item: GuestMenuItem = pizza, groups: GuestExtraGroup[] = [crust, toppings]) {
  const onAdd = vi.fn();
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <DishSheet qrToken="tok" item={item} groups={groups} onAdd={onAdd} onClose={onClose} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return { onAdd, onClose };
}

const addButton = () => screen.getByRole('button', { name: /^Add item/ });

describe('DishSheet', () => {
  beforeEach(() => {
    api.quote.mockResolvedValue(quote(250));
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('addDisabledUntilRequiredChosen', () => {
    show();

    expect(screen.getByText('Required · pick 1')).toBeTruthy();
    expect(addButton()).toBeDisabled();
    expect(api.quote).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('radio', { name: /Thin crust/ }));

    expect(addButton()).toBeEnabled();
  });

  it('radioReplacesCheckboxAdds', () => {
    show();

    fireEvent.click(screen.getByRole('radio', { name: /Thin crust/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Pan crust/ }));
    expect(screen.getByRole('radio', { name: /Thin crust/ })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /Pan crust/ })).toBeChecked();

    fireEvent.click(screen.getByRole('checkbox', { name: /Paneer/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Olives/ }));
    expect(screen.getByRole('checkbox', { name: /Paneer/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Olives/ })).toBeChecked();
    expect(screen.getByText('Up to 3')).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox', { name: /Corn/ }));
    // Three picked: the rest wait until one is taken off.
    expect(screen.getByRole('checkbox', { name: /Egg/ })).toBeDisabled();
  });

  it('collapsedAfterFourOptions', () => {
    show();

    expect(screen.getByRole('checkbox', { name: /Egg/ })).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: /Chicken/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '+2 more' }));
    expect(screen.getByRole('checkbox', { name: /Chicken/ })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: /Jalapeno/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'see less' }));
    expect(screen.queryByRole('checkbox', { name: /Chicken/ })).toBeNull();
  });

  it('clearEmptiesAnOptionalGroup', () => {
    show();

    fireEvent.click(screen.getByRole('checkbox', { name: /Paneer/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Olives/ }));
    // Only the optional group offers Clear.
    expect(screen.getAllByRole('button', { name: /^Clear/ })).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Clear Add toppings' }));

    expect(screen.getByRole('checkbox', { name: /Paneer/ })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Olives/ })).not.toBeChecked();
  });

  it('totalComesFromTheQuote', async () => {
    api.quote.mockResolvedValue(quote(333));
    show();

    fireEvent.click(screen.getByRole('radio', { name: /Pan crust/ }));
    await waitFor(() => expect(addButton()).toHaveTextContent('Add item ₹333'));
    expect(api.quote).toHaveBeenLastCalledWith('tok', 'menu:pizza@~crust=pan', 1);

    // A number no addition of the menu prices gives: the button shows the API's, not its own.
    api.quote.mockResolvedValue(quote(777.5));
    fireEvent.click(screen.getByRole('button', { name: 'One more' }));

    await waitFor(() => expect(addButton()).toHaveTextContent('Add item ₹777.50'));
    expect(api.quote).toHaveBeenLastCalledWith('tok', 'menu:pizza@~crust=pan', 2);
  });

  it('quoteFailureHidesTheTotalAndKeepsAdd', async () => {
    api.quote.mockRejectedValue(new GuestApiError('Too many requests', 429));
    const { onAdd } = show();

    fireEvent.click(screen.getByRole('radio', { name: /Thin crust/ }));
    await waitFor(() => expect(api.quote).toHaveBeenCalled());
    await waitFor(() => expect(addButton()).toHaveTextContent(/^Add item$/));

    expect(addButton()).toBeEnabled();
    fireEvent.click(addButton());
    expect(onAdd).toHaveBeenCalledWith('menu:pizza@~crust=thin', 1);
  });

  it('sheetSendsCanonicalRef', () => {
    const { onAdd } = show(
      {
        ...pizza,
        price: null,
        portions: [
          { id: 'half', name: 'Half', price: 200 },
          { id: 'full', name: 'Full', price: 350 },
        ],
      },
      [toppings, crust],
    );

    expect(screen.getByText('Choose your size')).toBeTruthy();
    expect(addButton()).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: /Half/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Paneer/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Olives/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Thin crust/ }));
    fireEvent.click(screen.getByRole('button', { name: 'One more' }));
    fireEvent.click(addButton());

    expect(onAdd).toHaveBeenCalledWith('menu:pizza@half~crust=thin~top=olives~top=paneer', 2);
  });

  it.each([
    ['B then A', ['pan', 'thin']],
    ['A then B', ['thin', 'pan']],
  ])('aSlowQuoteForAnOldChoiceNeverShows (%s)', async (_, order) => {
    const pending: Record<string, (q: GuestQuote) => void> = {};
    api.quote.mockImplementation(
      (_token: string, ref: string) =>
        new Promise<GuestQuote>((resolve) => {
          pending[ref.split('=')[1]] = resolve;
        }),
    );
    show();

    fireEvent.click(screen.getByRole('radio', { name: /Thin crust/ }));
    await waitFor(() => expect(pending.thin).toBeDefined());
    fireEvent.click(screen.getByRole('radio', { name: /Pan crust/ }));
    await waitFor(() => expect(pending.pan).toBeDefined());

    const totals: Record<string, number> = { thin: 111, pan: 222 };
    for (const id of order) {
      await act(async () => pending[id](quote(totals[id])));
      expect(addButton()).not.toHaveTextContent('₹111');
    }
    await waitFor(() => expect(addButton()).toHaveTextContent('Add item ₹222'));
  });

  it('aPickedOptionStaysShownAfterSeeLess', () => {
    show();

    fireEvent.click(screen.getByRole('button', { name: '+2 more' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Chicken/ }));
    fireEvent.click(screen.getByRole('button', { name: 'see less' }));

    expect(screen.getByRole('checkbox', { name: /Chicken/ })).toBeChecked();
    expect(screen.queryByRole('checkbox', { name: /Jalapeno/ })).toBeNull();
  });

  it('showsThePhotoAndTheDescriptionUnderTheName', () => {
    show({ ...pizza, photoUrl: '/api/public/cafe/t/tok/photos/dish-a.jpg' });

    expect(screen.getByText('Onion, capsicum, tomato')).toBeTruthy();
    const photo = screen.getByRole('img', { name: 'Farmhouse Pizza' }) as HTMLImageElement;
    expect(photo.src).toContain('/photos/dish-a.jpg');

    fireEvent.error(photo);
    expect(screen.queryByRole('img', { name: 'Farmhouse Pizza' })).toBeNull();
  });

  it('aDishWithoutAPhotoHasNoImage', () => {
    show();

    expect(screen.queryByRole('img', { name: 'Farmhouse Pizza' })).toBeNull();
  });

  it('aPlainDishCanBeAddedStraightAway', async () => {
    const { onAdd } = show({ ...pizza, extraGroupIds: null }, []);

    await waitFor(() => expect(addButton()).toHaveTextContent('Add item ₹250'));
    fireEvent.click(addButton());

    expect(onAdd).toHaveBeenCalledWith('menu:pizza', 1);
  });

  it('aSoldOutDishCanBeReadButNotAdded', () => {
    show({ ...pizza, soldOut: true, extraGroupIds: null }, []);

    expect(screen.getByText('Onion, capsicum, tomato')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
    expect(api.quote).not.toHaveBeenCalled();
  });
});
