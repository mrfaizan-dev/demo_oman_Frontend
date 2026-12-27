import type { Metadata, Viewport } from 'next';
import './globals.css';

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
  themeColor: '#F3F6F4',
  width: 'device-width',
  initialScale: 1,
};

const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500..700&family=Noto+Sans+Arabic:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* Load fonts at runtime to avoid Next 15 next/font/google regex crash on Vercel */}
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      </head>
      <body
        className="bg-canvas text-ink antialiased selection:bg-forest/15 selection:text-forest"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
