import './global.css';
import { getSite } from '../lib/content';

const site = getSite();

// Files in /public are not automatically prefixed by Next's basePath, so build
// the URLs explicitly. Empty in local dev, /<repo> in GitHub Pages CI.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const asset = (p: string) => `${basePath}${p}`;

export const metadata = {
  title: site.title,
  description: site.description,
  manifest: asset('/manifest.webmanifest'),
  icons: {
    icon: [
      { url: asset('/favicon.ico'), sizes: 'any' },
      { url: asset('/favicon-32x32.png'), type: 'image/png', sizes: '32x32' },
      { url: asset('/favicon-16x16.png'), type: 'image/png', sizes: '16x16' },
    ],
    apple: asset('/apple-touch-icon.png'),
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#08090a',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
