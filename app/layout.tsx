import type { Metadata, Viewport } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import '@/lib/zodConfig';
import { getSiteUrl } from '@/config/site';
import { OfflineIndicator } from '@/components/shared/PWAInstallControls';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-next-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-next-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-next-mono',
  display: 'swap',
});

const SITE_URL = getSiteUrl();

export const viewport: Viewport = {
  themeColor: '#10b981',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'FLIPPER LAB — HARDWARE. DECODED.',
    template: '%s | FLIPPER LAB',
  },
  description:
    'An interactive, browser-isolated educational hardware simulator for understanding embedded systems, electronic components, communication protocols, and defensive cybersecurity.',
  applicationName: 'FLIPPER LAB',
  keywords: [
    'hardware simulator',
    'embedded systems education',
    'Flipper Zero educational simulator',
    'Flipper One simulator',
    'protocol analyzer simulator',
    'electronics workbench',
    'defensive cybersecurity lab',
  ],
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'FLIPPER LAB',
  },
  openGraph: {
    title: 'FLIPPER LAB — HARDWARE. DECODED.',
    description:
      'An interactive, browser-isolated educational hardware simulator for understanding embedded systems, electronic components, communication protocols, and defensive cybersecurity.',
    type: 'website',
    siteName: 'FLIPPER LAB',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'FLIPPER LAB — Educational Hardware & Protocol Simulator',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FLIPPER LAB — HARDWARE. DECODED.',
    description:
      'An interactive, browser-isolated educational hardware simulator for embedded systems, electronics, protocols, and defensive cybersecurity.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`dark ${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-background text-foreground antialiased" suppressHydrationWarning>
        {children}
        <OfflineIndicator />
      </body>
    </html>
  );
}

