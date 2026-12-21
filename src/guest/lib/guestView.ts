import type { GuestOrderStatus } from '../types/guest';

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

/** Menu price as shown on the card: whole rupees without ".00" (display only, the server's number). */
export function menuPrice(amount: number): string {
  return Number.isInteger(amount) ? `₹${amount}` : rupees(amount);
}
