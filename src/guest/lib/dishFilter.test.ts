import { describe, expect, it } from 'vitest';
import type { GuestMenuItem } from '../types/guest';
import { filtersWorthShowing, passes, type DishFilter } from './dishFilter';

const off: DishFilter = { veg: false, nonVeg: false, bestseller: false };

function dish(over: Partial<GuestMenuItem> = {}): GuestMenuItem {
  return { sellableRef: 'menu:x', name: 'X', price: 10, portions: null, soldOut: false, ...over };
}

describe('passes', () => {
  it('shows everything when no filter is on', () => {
    expect(passes(dish(), off)).toBe(true);
    expect(passes(dish({ foodType: 'NON_VEG' }), off)).toBe(true);
  });

  it('Veg keeps only VEG', () => {
    const veg = { ...off, veg: true };

    expect(passes(dish({ foodType: 'VEG' }), veg)).toBe(true);
    expect(passes(dish({ foodType: 'EGG' }), veg)).toBe(false);
    expect(passes(dish({ foodType: 'NON_VEG' }), veg)).toBe(false);
  });

  it('Non-veg keeps EGG and NON_VEG', () => {
    const nonVeg = { ...off, nonVeg: true };

    expect(passes(dish({ foodType: 'EGG' }), nonVeg)).toBe(true);
    expect(passes(dish({ foodType: 'NON_VEG' }), nonVeg)).toBe(true);
    expect(passes(dish({ foodType: 'VEG' }), nonVeg)).toBe(false);
  });

  it('hides an unmarked dish as soon as Veg or Non-veg is on', () => {
    expect(passes(dish({ foodType: null }), { ...off, veg: true })).toBe(false);
    expect(passes(dish(), { ...off, nonVeg: true })).toBe(false);
  });

  it('Bestseller keeps only bestsellers, marked or not', () => {
    const best = { ...off, bestseller: true };

    expect(passes(dish({ bestseller: true }), best)).toBe(true);
    expect(passes(dish({ bestseller: false }), best)).toBe(false);
    expect(passes(dish(), best)).toBe(false);
  });

  it('Bestseller and Veg must both hold', () => {
    const both = { veg: true, nonVeg: false, bestseller: true };

    expect(passes(dish({ foodType: 'VEG', bestseller: true }), both)).toBe(true);
    expect(passes(dish({ foodType: 'VEG', bestseller: false }), both)).toBe(false);
    expect(passes(dish({ foodType: 'NON_VEG', bestseller: true }), both)).toBe(false);
  });
});

describe('filtersWorthShowing', () => {
  it('offers nothing while no dish is marked', () => {
    expect(filtersWorthShowing([dish(), dish()])).toEqual({
      veg: false,
      nonVeg: false,
      bestseller: false,
    });
  });

  it('offers only the chips that have a dish behind them', () => {
    expect(filtersWorthShowing([dish({ foodType: 'VEG' }), dish({ bestseller: true })])).toEqual({
      veg: true,
      nonVeg: false,
      bestseller: true,
    });
    expect(filtersWorthShowing([dish({ foodType: 'EGG' })])).toEqual({
      veg: false,
      nonVeg: true,
      bestseller: false,
    });
  });
});
