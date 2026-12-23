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
