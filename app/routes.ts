import { index, route, type RouteConfig } from '@react-router/dev/routes';

/** Public pages only: this app has no sign-in. */
export default [
  index('../src/guest/routes/home.tsx'),
  route('t/:qrToken', '../src/guest/routes/table-order.tsx'),
] satisfies RouteConfig;
