import type { Metadata } from 'next';
import { WhatsAppPage } from '@/components/WhatsAppPage';

export const metadata: Metadata = {
  title: 'سوق الجملة للخضروات والفواكة',
  description:
    'Clean mobile WhatsApp-style ordering chat connected directly to the Wholesale Souq FastAPI backend.',
};

export default function WhatsAppRoute() {
  return <WhatsAppPage />;
}
