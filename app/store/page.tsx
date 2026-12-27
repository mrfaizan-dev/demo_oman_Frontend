import type { Metadata } from 'next';
import { StorefrontPage } from '@/components/StorefrontPage';

export const metadata: Metadata = {
  title: 'Wholesale Souq - سوق الجملة | Storefront',
  description:
    'Browse Wholesale Souq Oman categories and open the embedded AI ordering assistant in the corner.',
};

export default function StorePage() {
  return <StorefrontPage />;
}
