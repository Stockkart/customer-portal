import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  type MetaFunction,
  type LinksFunction,
} from 'react-router';
import { ThemeProvider } from '@inventory-platform/shell';
import { THEME_PRE_PAINT_SCRIPT } from '@inventory-platform/ui-kit';
import { QueryProvider } from '@inventory-platform/query';
import './styles.css';

export const meta: MetaFunction = () => [
  { title: 'Order from your table' },
  { name: 'robots', content: 'noindex, nofollow' },
];

// Set by the deploy script (VITE_BUILD_SHA=<commit>, scripts/deploy/cloudflare-deploy.sh) so
// the live commit can be checked; 'local' for dev builds. Rendered in Layout.
const BUILD_SHA = import.meta.env.VITE_BUILD_SHA || 'local';

export const links: LinksFunction = () => [
  {
    rel: 'icon',
    href: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
    type: 'image/svg+xml',
  },
  { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
  {
    rel: 'preconnect',
    href: 'https://fonts.gstatic.com',
    crossOrigin: 'anonymous',
  },
  {
    rel: 'stylesheet',
    href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400..800;1,400..800&display=swap',
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="build-sha" content={BUILD_SHA} />
        <Meta />
        <Links />
        <script dangerouslySetInnerHTML={{ __html: THEME_PRE_PAINT_SCRIPT }} />
      </head>
      <body>
        <QueryProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </QueryProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function HydrateFallback() {
  return null;
}

export default function App() {
  return <Outlet />;
}
