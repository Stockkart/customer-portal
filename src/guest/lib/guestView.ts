import type { GuestOrder, GuestOrderStatus } from '../types/guest';

/** Display only: every amount is computed by the server. */
export function rupees(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

export const STATUS_LABEL: Record<GuestOrderStatus, string> = {
  AWAITING_PAYMENT: 'Waiting for payment',
  CUSTOMER_SAYS_PAID: 'Guest says paid',
  READY: 'Ready for kitchen',
  SENT: 'Sent to kitchen',
  REJECTED: 'Rejected',
};

/** A sent order is cooking until the cafe marks it delivered; an older API does not say. */
export function statusLabel(order: Pick<GuestOrder, 'status' | 'delivered'>): string {
  if (order.status !== 'SENT' || order.delivered === undefined) return STATUS_LABEL[order.status];
  return order.delivered ? 'Delivered' : 'Cooking';
}

/** Menu price as shown on the card: whole rupees without ".00" (display only, the server's number). */
export function menuPrice(amount: number): string {
  return Number.isInteger(amount) ? `₹${amount}` : rupees(amount);
}

/** Order time as the cafe sees it (IST clock), e.g. "7:21 pm"; empty when the server sent none. */
export function orderTime(iso: string): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** A section's dot and tile edge, by its place in the whole menu, as on the shop app's Sell screen. */
export function toneClass(index: number): string {
  return `guest-tone-${index % 6}`;
}
