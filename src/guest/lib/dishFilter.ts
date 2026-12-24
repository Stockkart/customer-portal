import type { GuestMenuItem } from '../types/guest';

/** The menu's filters. Veg and Non-veg exclude each other; Bestseller combines with either. */
export interface DishFilter {
  veg: boolean;
  nonVeg: boolean;
  bestseller: boolean;
}

export const NO_FILTER: DishFilter = { veg: false, nonVeg: false, bestseller: false };

export function anyFilter(filter: DishFilter): boolean {
  return filter.veg || filter.nonVeg || filter.bestseller;
}

/**
 * Whether a dish is shown under the filter. Veg keeps only `VEG`; Non-veg keeps `EGG` and
 * `NON_VEG`; with either on, a dish the shop never marked is hidden rather than guessed at.
 */
export function passes(item: GuestMenuItem, filter: DishFilter): boolean {
  if (filter.veg && item.foodType !== 'VEG') return false;
  if (filter.nonVeg && item.foodType !== 'EGG' && item.foodType !== 'NON_VEG') return false;
  if (filter.bestseller && !item.bestseller) return false;
  return true;
}

/** The filters that would show at least one dish, so a tap never empties the menu. */
export function filtersWorthShowing(items: GuestMenuItem[]): DishFilter {
  return {
    veg: items.some((i) => passes(i, { ...NO_FILTER, veg: true })),
    nonVeg: items.some((i) => passes(i, { ...NO_FILTER, nonVeg: true })),
    bestseller: items.some((i) => passes(i, { ...NO_FILTER, bestseller: true })),
  };
}
