import { describe, expect, it } from 'vitest';
import { orderTime } from './guestView';

describe('orderTime', () => {
  it('shows the order time on the IST clock', () => {
    expect(orderTime('2026-12-21T13:51:00Z')).toBe('7:21 pm');
    expect(orderTime('')).toBe('');
  });
});
