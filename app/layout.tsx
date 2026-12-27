import type { Metadata, Viewport } from 'next';
import { Fraunces, Plus_Jakarta_Sans, Noto_Sans_Arabic } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-fraunces',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Wholesale Souq Order Desk',
  description:
    'Premium bilingual Arabic/English wholesale produce ordering assistant connected to the Wholesale Souq FastAPI backend.',
  openGraph: {
    title: 'Wholesale Souq Order Desk',
    description:
      'Premium bilingual Arabic/English wholesale produce ordering assistant connected to the Wholesale Souq FastAPI backend.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Wholesale Souq Order Desk',
    description:
      'Premium bilingual Arabic/English wholesale produce ordering assistant connected to the Wholesale Souq FastAPI backend.',
  },
};

export const viewport: Viewport = {
  themeColor: '#F7F5F0',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${jakarta.variable} ${notoArabic.variable}`}
    >
      <body className="bg-canvas text-ink antialiased selection:bg-forest/15 selection:text-forest" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
