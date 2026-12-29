import { describe, expect, it } from 'vitest';
import { orderTime, statusLabel } from './guestView';

describe('orderTime', () => {
  it('shows the order time on the IST clock', () => {
    expect(orderTime('2026-12-21T13:51:00Z')).toBe('7:21 pm');
    expect(orderTime('')).toBe('');
  });
});

describe('statusLabel', () => {
  it('says cooking, then delivered, once the order is in the kitchen', () => {
    expect(statusLabel({ status: 'SENT', delivered: false })).toBe('Cooking');
    expect(statusLabel({ status: 'SENT', delivered: true })).toBe('Delivered');
  });

  it('keeps the older words for an API that does not say', () => {
    expect(statusLabel({ status: 'SENT' })).toBe('Sent to kitchen');
    expect(statusLabel({ status: 'READY', delivered: false })).toBe('Ready for kitchen');
  });
});
