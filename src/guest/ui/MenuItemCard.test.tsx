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

function show(item: GuestMenuItem) {
  const onChange = vi.fn();
  const onCustomize = vi.fn();
  render(
    <ThemeProvider>
      <MenuItemCard item={item} cart={{}} onChange={onChange} onCustomize={onCustomize} />
    </ThemeProvider>,
  );
  return { onChange, onCustomize };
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

  it('longDescriptionExpandsWithMore', () => {
    show({ ...chips, description: 'Thin potato slices fried crisp and salted. '.repeat(5) });

    fireEvent.click(screen.getByRole('button', { name: /^more/ }));

    const less = screen.getByRole('button', { name: /^less/ });
    expect(less.getAttribute('aria-expanded')).toBe('true');
    expect(less.getAttribute('aria-label')).toContain('Potato Chips');
  });

  it('aDescriptionThatNeedsTwoLinesOnASmallPhoneStillOffersMore', () => {
    show({ ...chips, description: 'Crisp slices tossed in house masala, with mint chutney' });

    expect(screen.getByRole('button', { name: /^more/ })).toBeTruthy();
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

  it('aShortDescriptionHasNoMoreButton', () => {
    show({ ...chips, description: 'Crispy and salted' });

    expect(screen.getByText('Crispy and salted')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^more/ })).toBeNull();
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

  it('customisableCaptionOnlyForChoices', () => {
    show({
      ...chips,
      price: null,
      portions: [
        { id: 'half', name: 'Half', price: 40 },
        { id: 'full', name: 'Full', price: 60 },
      ],
    });
    expect(screen.getByText('customisable')).toBeTruthy();

    cleanup();
    show(chips);
    expect(screen.queryByText('customisable')).toBeNull();
  });

  it('aSoldOutDishStillShowsItsDetails', () => {
    show({ ...chips, soldOut: true, foodType: 'NON_VEG' });

    expect(screen.getByText('Sold out')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Non-veg' })).toBeTruthy();
  });

  it('soldOutDishShowsNoAdd', () => {
    // The API marks a dish sold out when a required extra group has too few options left.
    const { onCustomize } = show({ ...chips, soldOut: true, extraGroupIds: ['crust'] });

    expect(screen.getByText('Sold out')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Add/ })).toBeNull();
    expect(onCustomize).not.toHaveBeenCalled();
  });

  it('aDishWithExtrasIsCustomisable', () => {
    const { onCustomize } = show({ ...chips, extraGroupIds: ['crust'] });

    expect(screen.getByText('customisable')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add Potato Chips' }));
    expect(onCustomize).toHaveBeenCalled();
  });
});
