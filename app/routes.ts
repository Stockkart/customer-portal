import { index, route, type RouteConfig } from '@react-router/dev/routes';

/** Public pages only: this app has no sign-in. */
export default [
  index('../src/guest/routes/home.tsx'),
  // Printed QR codes carry /t/<token>; newer links read /<shop-name>/<token>. The table is found
  // by the token alone, so the name is only for people and never has to match.
  route('t/:qrToken', '../src/guest/routes/table-order.tsx'),
  route(':shop/:qrToken', '../src/guest/routes/table-order.tsx', { id: 'table-order-named' }),
] satisfies RouteConfig;
