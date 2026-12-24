import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@inventory-platform/ui-kit';
import type { GuestMenuItem } from '../types/guest';
import { MenuItemCard } from './MenuItemCard';

afterEach(() => {
  cleanup();
});

const chips: GuestMenuItem = {
  sellableRef: 'menu:chips',
  name: 'Potato Chips',
  price: 60,
  portions: null,
  soldOut: false,
};

function show(item: GuestMenuItem, cart: Record<string, number> = {}) {
  const onChange = vi.fn();
  const onOpen = vi.fn();
  const onReview = vi.fn();
  render(
    <ThemeProvider>
      <MenuItemCard
        item={item}
        cart={cart}
        onChange={onChange}
        onOpen={onOpen}
        onReview={onReview}
      />
    </ThemeProvider>,
  );
  return { onChange, onOpen, onReview };
}

describe('MenuItemCard', () => {
  it('showsMarkSpicyAndBestseller', () => {
    show({ ...chips, foodType: 'VEG', spicy: true, bestseller: true });

    expect(screen.getByRole('img', { name: 'Veg' })).toBeTruthy();
    expect(screen.getByText('Spicy')).toBeTruthy();
    expect(screen.getByText('Bestseller')).toBeTruthy();
  });

  it('anUnmarkedDishShowsNoneOfThem', () => {
    show(chips);

    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByText('Spicy')).toBeNull();
    expect(screen.queryByText('Bestseller')).toBeNull();
  });

  it('theDescriptionIsNotOnTheTile', () => {
    show({ ...chips, description: 'Crispy and salted' });

    expect(screen.queryByText('Crispy and salted')).toBeNull();
  });

  it('tappingTheTileOpensTheDishAndAddsNothing', () => {
    const { onOpen, onChange } = show(chips);

    fireEvent.click(screen.getByRole('button', { name: 'View Potato Chips' }));

    expect(onOpen).toHaveBeenCalledWith(chips);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('minusOnADishWithPortionsGoesToItsLines', () => {
    const portions = [
      { id: 'half', name: 'Half', price: 40 },
      { id: 'full', name: 'Full', price: 60 },
    ];
    const { onReview } = show({ ...chips, price: null, portions }, { 'menu:chips@half': 1 });

    fireEvent.click(screen.getByRole('button', { name: 'Change Potato Chips' }));

    expect(onReview).toHaveBeenCalled();
  });

  it('aBrokenPhotoFallsBackToTheNoPhotoLayout', () => {
    show({ ...chips, photoUrl: '/api/public/cafe/t/tok/photos/dish-a.jpg' });

    fireEvent.error(screen.getByRole('img', { name: 'Potato Chips' }));

    expect(screen.queryByRole('img', { name: 'Potato Chips' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add one Potato Chips' })).toBeTruthy();
  });

  it('aPhotoAddressFromAnotherHostIsNotLoaded', () => {
    show({ ...chips, photoUrl: 'https://tracker.example.com/a.jpg' });

    expect(screen.queryByRole('img', { name: 'Potato Chips' })).toBeNull();
  });

  it('photoHasTheDishNameAsAlt', () => {
    show({ ...chips, photoUrl: '/api/public/cafe/t/tok/photos/dish-a.jpg' });

    const photo = screen.getByRole('img', { name: 'Potato Chips' }) as HTMLImageElement;

    expect(photo.src).toContain('/api/public/cafe/t/tok/photos/dish-a.jpg');
    expect(photo.getAttribute('loading')).toBe('lazy');
  });

  it('noPhotoKeepsTheAddButton', () => {
    const { onChange } = show(chips);

    fireEvent.click(screen.getByRole('button', { name: 'Add one Potato Chips' }));

    expect(screen.queryByRole('img', { name: 'Potato Chips' })).toBeNull();
    expect(onChange).toHaveBeenCalledWith('menu:chips', 1);
  });

  it('theAddButtonStillWorksOnARowWithAPhoto', () => {
    const { onChange } = show({ ...chips, photoUrl: '/api/public/cafe/t/tok/photos/dish-a.jpg' });

    fireEvent.click(screen.getByRole('button', { name: 'Add one Potato Chips' }));

    expect(onChange).toHaveBeenCalledWith('menu:chips', 1);
  });

  it('portionCaptionOnlyForChoices', () => {
    show({
      ...chips,
      price: null,
      portions: [
        { id: 'half', name: 'Half', price: 40 },
        { id: 'full', name: 'Full', price: 60 },
      ],
    });
    expect(screen.getByText('2 portions')).toBeTruthy();

    cleanup();
    show(chips);
    expect(screen.queryByText(/portions/)).toBeNull();
  });

  it('aSoldOutDishStillShowsItsDetails', () => {
    show({ ...chips, soldOut: true, foodType: 'NON_VEG' });

    expect(screen.getByText('Sold out')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Non-veg' })).toBeTruthy();
  });

  it('soldOutDishShowsNoAdd', () => {
    // The API marks a dish sold out when a required extra group has too few options left.
    const { onOpen } = show({ ...chips, soldOut: true, extraGroupIds: ['crust'] });

    expect(screen.getByText('Sold out')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Add/ })).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('aDishWithExtrasOpensItsChooser', () => {
    const { onOpen } = show({ ...chips, extraGroupIds: ['crust'] });

    expect(screen.getByText('Choose extras')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add Potato Chips' }));
    expect(onOpen).toHaveBeenCalled();
  });
});
