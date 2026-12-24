import { describe, expect, it } from 'vitest';
import type { GuestMenu } from '../types/guest';
import { describeLine, menuRef } from './menuChoices';

// Fixtures copied from the API's MenuChoicesTest, so both sides build the same ref.
describe('menuRef', () => {
  it('keepsAPlainDishAndAPortionUnchanged', () => {
    expect(menuRef('menu:x', null, [])).toBe('menu:x');
    expect(menuRef('menu:x', 'half', [])).toBe('menu:x@half');
  });

  it('choicesWithoutAPortion', () => {
    expect(menuRef('menu:x', null, [{ groupId: 'crust', optionId: 'thin' }])).toBe(
      'menu:x@~crust=thin',
    );
  });

  it('encodeSortsByGroupThenOption', () => {
    const ref = menuRef('menu:x', 'half', [
      { groupId: 'top', optionId: 'paneer' },
      { groupId: 'top', optionId: 'olives' },
      { groupId: 'crust', optionId: 'thin' },
    ]);
    expect(ref).toBe('menu:x@half~crust=thin~top=olives~top=paneer');
  });

  it('hindiIdsSortByCodeUnit', () => {
    // Devanagari (U+0900..) sorts after Latin by code unit; localeCompare would not.
    const ref = menuRef('menu:x', null, [
      { groupId: 'top', optionId: 'पनीर' },
      { groupId: 'top', optionId: 'paneer' },
    ]);
    expect(ref).toBe('menu:x@~top=paneer~top=पनीर');
  });

  it('hindiPortionAndHindiOptionRoundTrip', () => {
    expect(menuRef('menu:x', 'छोटा', [{ groupId: 'परत', optionId: 'पतली' }])).toBe(
      'menu:x@छोटा~परत=पतली',
    );
  });

  it('upperCaseSortsBeforeLowerCase', () => {
    const ref = menuRef('menu:x', null, [
      { groupId: 'a', optionId: 'b' },
      { groupId: 'a', optionId: 'B' },
    ]);
    expect(ref).toBe('menu:x@~a=B~a=b');
  });
});

describe('describeLine', () => {
  const menu: GuestMenu = {
    shopName: 'Pizza Co',
    tableName: 'T1',
    pricesIncludeGst: true,
    paymentTiming: 'PAY_LAST',
    upiId: null,
    upiQrImageUrl: null,
    sections: [
      {
        title: 'Pizza',
        items: [
          {
            sellableRef: 'menu:pizza',
            name: 'Pizza',
            price: null,
            portions: [{ id: 'half', name: 'Half', price: 200 }],
            soldOut: false,
            extraGroupIds: ['crust', 'top'],
          },
          { sellableRef: 'menu:tea', name: 'Tea', price: 20, portions: null, soldOut: false },
        ],
      },
    ],
    extraGroups: [
      {
        id: 'crust',
        name: 'Crust',
        required: true,
        min: 1,
        max: 1,
        options: [{ id: 'thin', name: 'Thin crust', price: 0, foodType: null, available: true }],
      },
      {
        id: 'top',
        name: 'Toppings',
        required: false,
        min: 0,
        max: 3,
        options: [
          { id: 'paneer', name: 'Paneer', price: 40, foodType: 'VEG', available: true },
          { id: 'olives', name: 'Olives', price: 30, foodType: 'VEG', available: true },
        ],
      },
    ],
  };

  it('namesThePortionAndListsTheExtras', () => {
    expect(describeLine(menu, 'menu:pizza@half~crust=thin~top=olives~top=paneer')).toEqual({
      label: 'Pizza · Half',
      extras: ['Thin crust', 'Olives', 'Paneer'],
    });
  });

  it('aPlainLineHasNoExtras', () => {
    expect(describeLine(menu, 'menu:tea')).toEqual({ label: 'Tea', extras: [] });
  });

  it('extrasWithoutAPortionUseTheDishName', () => {
    expect(describeLine(menu, 'menu:pizza@~crust=thin')).toEqual({
      label: 'Pizza',
      extras: ['Thin crust'],
    });
  });
});
