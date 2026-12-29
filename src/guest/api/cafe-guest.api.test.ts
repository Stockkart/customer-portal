import { afterEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { cafeGuestApi, guestPhotoSrc } from './cafe-guest.api';

describe('cafeGuestApi.orders', () => {
  afterEach(() => vi.restoreAllMocks());

  it('asks for a URL the browser has not cached, so an old 410 cannot answer a new session', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: { success: true, data: [] } });
    await cafeGuestApi.orders('secret-1');
    await new Promise((resolve) => setTimeout(resolve, 2));
    await cafeGuestApi.orders('secret-2');

    const [, first] = get.mock.calls[0];
    const [, second] = get.mock.calls[1];
    expect(first?.headers).toEqual({ 'X-Group-Secret': 'secret-1' });
    expect(first?.params._).toBeTypeOf('number');
    expect(second?.params._).not.toBe(first?.params._);
  });
});

describe('cafeGuestApi.quote', () => {
  afterEach(() => vi.restoreAllMocks());

  it('asksTheApiToPriceOneLine', async () => {
    const answer = { name: 'Pizza', unitPrice: 290, lineTotal: 580, extras: [] };
    const post = vi
      .spyOn(axios, 'post')
      .mockResolvedValue({ data: { success: true, data: answer } });

    expect(await cafeGuestApi.quote('t k', 'menu:pizza@~crust=thin', 2)).toEqual(answer);
    expect(post).toHaveBeenCalledWith('http://localhost:8080/api/public/cafe/t/t%20k/quote', {
      sellableRef: 'menu:pizza@~crust=thin',
      quantity: 2,
    });
  });
});

describe('guestPhotoSrc', () => {
  it('puts the API origin in front of a relative photo address', () => {
    expect(guestPhotoSrc('/api/public/cafe/t/tok/photos/dish-a.jpg')).toBe(
      'http://localhost:8080/api/public/cafe/t/tok/photos/dish-a.jpg',
    );
  });

  it('accepts a full address on the API origin', () => {
    expect(guestPhotoSrc('http://localhost:8080/api/public/cafe/t/t/photos/a.jpg')).toBe(
      'http://localhost:8080/api/public/cafe/t/t/photos/a.jpg',
    );
  });

  it.each([
    'https://tracker.example.com/a.jpg',
    '//evil.example.com/a.jpg',
    'javascript:alert(1)',
    'data:image/svg+xml,<svg/>',
    'photos/a.jpg',
    '',
  ])('refuses %s', (value) => {
    expect(guestPhotoSrc(value)).toBeNull();
  });
});

describe('a refused call', () => {
  afterEach(() => vi.restoreAllMocks());

  const refuse = (response?: { status: number; data: unknown }) =>
    vi.spyOn(axios, 'post').mockRejectedValue({ isAxiosError: true, response });

  it('shows the reason the API gave', async () => {
    const reason = 'This customer has already used this voucher';
    refuse({ status: 400, data: { success: false, data: { message: reason }, error: reason } });

    await expect(cafeGuestApi.quote('t', 'menu:tea', 1)).rejects.toMatchObject({
      message: reason,
      status: 400,
    });
  });

  it('says the cafe was not reached only when there was no answer', async () => {
    refuse();

    await expect(cafeGuestApi.quote('t', 'menu:tea', 1)).rejects.toThrow(
      'Could not reach the cafe',
    );
  });

  it('does not blame the connection for an answer with no reason', async () => {
    refuse({ status: 502, data: '<html>Bad gateway</html>' });

    await expect(cafeGuestApi.quote('t', 'menu:tea', 1)).rejects.toThrow(
      'Something went wrong. Try again.',
    );
  });
});
