import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/components/providers/app-provider';
import { AppShell } from '@/components/layout/app-shell';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'TypeRush — Master Your Speed. Own Every Keystroke.',
    template: '%s | TypeRush',
  },
  description:
    'A precision dark-mode typing speed gaming platform with 7 game modes, real-time analytics, interactive QWERTY keyboard, achievements, global leaderboards, and multiplayer races.',
  keywords: [
    'typing test',
    'typing game',
    'WPM',
    'typing speed',
    'multiplayer typing race',
    'TypeRush',
    'keyboard practice',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'TypeRush — Master Your Speed. Own Every Keystroke.',
    description:
      'Train speed, accuracy, and consistency with 7 competitive typing modes, deep analytics, and live multiplayer races.',
    type: 'website',
    siteName: 'TypeRush',
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TypeRush — Master Your Speed. Own Every Keystroke.',
    description:
      'Train speed, accuracy, and consistency with 7 competitive typing modes, deep analytics, and live multiplayer races.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
    },
  },
  verification: {
    google: 'Jts8lS3W0sD0Xu8hkI_ET0-RR_NHEOR6HBTXhBU4SEo',
  },
};

export const viewport: Viewport = {
  themeColor: '#06060b',
};

const themeInitScript = `
(function() {
  try {
    var raw = localStorage.getItem('typerush_preferences_v1');
    var theme = raw ? (JSON.parse(raw).theme || 'dark') : 'dark';
    var root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme === 'light' ? 'light' : 'dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased text-slate-50 bg-[#050508] selection:bg-violet-500/35 selection:text-white transition-colors duration-200">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
