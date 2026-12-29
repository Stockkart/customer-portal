import axios from 'axios';
import type { ApiResponse } from '@inventory-platform/contracts';
import type {
  GuestMenu,
  GuestOrder,
  GuestPlaceOrderInput,
  GuestQuote,
  GuestVoucherPreview,
} from '../types/guest';

/**
 * The guest page has no login, so it must not use the shared `apiClient`: that adds a bearer token
 * and bounces a 401 to the login screen. Same base-URL rule as the mobile invoice upload.
 */
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';
const PUBLIC_BASE_URL = `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}/api/public/cafe`;

/**
 * A dish photo's address. The API sends it relative to its own origin and the page lives elsewhere,
 * so the origin is put in front. Anything that is not an address on the API's origin is refused
 * (null), so a bad value can neither load a stranger's image nor become a script.
 */
export function guestPhotoSrc(photoUrl: string): string | null {
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  if (photoUrl.startsWith('/') && !photoUrl.startsWith('//')) return `${origin}${photoUrl}`;
  return photoUrl.startsWith(`${origin}/`) ? photoUrl : null;
}

export class GuestApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function call<T>(work: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  try {
    return (await work).data.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const { response } = error;
      // A refusal carries its reason in `error`, not in `message`.
      const body = response?.data as { error?: string; message?: string } | undefined;
      throw new GuestApiError(
        response
          ? body?.error || body?.message || 'Something went wrong. Try again.'
          : 'Could not reach the cafe. Check your connection and try again.',
        response?.status ?? 0,
      );
    }
    throw error;
  }
}

const headers = (secret: string | null, idempotencyKey?: string) => ({
  ...(secret ? { 'X-Group-Secret': secret } : {}),
  ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
});

export const cafeGuestApi = {
  menu: (qrToken: string): Promise<GuestMenu> =>
    call(axios.get(`${PUBLIC_BASE_URL}/t/${encodeURIComponent(qrToken)}/menu`)),

  /** The API prices one configured line, so the page never adds or multiplies prices. */
  quote: (qrToken: string, sellableRef: string, quantity: number): Promise<GuestQuote> =>
    call(
      axios.post(`${PUBLIC_BASE_URL}/t/${encodeURIComponent(qrToken)}/quote`, {
        sellableRef,
        quantity,
      }),
    ),

  /** What a voucher takes off the picked order; asking does not use it up. */
  voucher: (qrToken: string, input: GuestPlaceOrderInput): Promise<GuestVoucherPreview> =>
    call(axios.post(`${PUBLIC_BASE_URL}/t/${encodeURIComponent(qrToken)}/voucher`, input)),

  /** The first order opens the table session; its response carries the session secret. */
  firstOrder: (
    qrToken: string,
    input: GuestPlaceOrderInput,
    idempotencyKey: string,
  ): Promise<GuestOrder> =>
    call(
      axios.post(`${PUBLIC_BASE_URL}/t/${encodeURIComponent(qrToken)}/orders`, input, {
        headers: headers(null, idempotencyKey),
      }),
    ),

  reorder: (
    secret: string,
    input: GuestPlaceOrderInput,
    idempotencyKey: string,
  ): Promise<GuestOrder> =>
    call(
      axios.post(`${PUBLIC_BASE_URL}/g/orders`, input, {
        headers: headers(secret, idempotencyKey),
      }),
    ),

  /**
   * The secret travels in a header, so the URL is the same for every session. A browser keeps a
   * 410 ("session ended") under that URL and hands it back for a brand-new, valid session too,
   * so the guest who orders again is told at once that the session ended. The timestamp makes
   * each poll a URL the browser has not seen.
   */
  orders: (secret: string): Promise<GuestOrder[]> =>
    call(
      axios.get(`${PUBLIC_BASE_URL}/g/orders`, {
        headers: headers(secret),
        params: { _: Date.now() },
      }),
    ),

  paidClaim: (secret: string, orderId: string): Promise<GuestOrder> =>
    call(
      axios.post(
        `${PUBLIC_BASE_URL}/g/orders/${encodeURIComponent(orderId)}/paid-claim`,
        undefined,
        { headers: headers(secret) },
      ),
    ),
};
