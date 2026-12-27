import type { QuickAction } from './wholesale-types';

/**
 * Bilingual quick actions that dispatch real prompts to the existing FastAPI backend.
 * Zero invented products, prices, or stock data.
 */
export const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'fruits',
    label: 'Fruits',
    labelAr: 'فواكه',
    prompt: 'Show me fruit options from the catalogue.',
    action: 'chat',
    group: 'explore',
  },
  {
    id: 'vegetables',
    label: 'Vegetables',
    labelAr: 'خضروات',
    prompt: 'Show me vegetable options from the catalogue.',
    action: 'chat',
    group: 'explore',
  },
  {
    id: 'apples',
    label: 'Apples',
    labelAr: 'تفاح',
    prompt: 'السلام عليكم، أريد خيارات التفاح وأسعارها.',
    action: 'chat',
    group: 'explore',
  },
  {
    id: 'bananas',
    label: 'Bananas',
    labelAr: 'موز',
    prompt: 'Show me banana options and pack sizes.',
    action: 'chat',
    group: 'explore',
  },
  {
    id: 'tomatoes-onions',
    label: 'Tomatoes & onions',
    labelAr: 'طماطم وبصل',
    prompt: 'أريد خيارات الطماطم والبصل.',
    action: 'chat',
    group: 'explore',
  },
  {
    id: 'offers',
    label: 'Offers & value packs',
    labelAr: 'عروض',
    prompt: 'What current offers, seasonal picks, or value packs are listed in the catalogue?',
    action: 'chat',
    group: 'explore',
  },
  {
    id: 'half-box',
    label: 'Half carton / box',
    labelAr: 'نصف كرتون',
    prompt: 'Show me separately listed half-box and half-carton options.',
    action: 'chat',
    group: 'explore',
  },
  {
    id: 'full-carton',
    label: 'Full cartons',
    labelAr: 'كرتون كامل',
    prompt: 'Show me full carton options only.',
    action: 'chat',
    group: 'explore',
  },
  {
    id: 'start-order',
    label: 'Start an order',
    labelAr: 'بدء طلب',
    prompt: 'أريد 2 كرتون طماطم و1 كيس بصل. ساعدني في تجهيز الطلب.',
    action: 'chat',
    group: 'order',
  },
  {
    id: 'delivery',
    label: 'Delivery fees',
    labelAr: 'التوصيل',
    prompt: 'هل التوصيل متوفر إلى مسقط وبركاء؟ وما رسوم التوصيل؟',
    action: 'chat',
    group: 'order',
  },
  {
    id: 'b2b',
    label: 'Restaurant / hotel',
    labelAr: 'فنادق ومطاعم',
    prompt: 'I manage a restaurant and need regular wholesale supply. What details do you need?',
    action: 'chat',
    group: 'order',
  },
  {
    id: 'support',
    label: 'Support & returns',
    labelAr: 'الدعم والشكاوى',
    prompt: 'وصلني منتج تالف، كيف أقدم شكوى؟',
    action: 'chat',
    group: 'order',
  },
];

export const SUPPORT_PROMPTS = [
  {
    id: 'delivery-areas',
    title: 'Delivery areas & fees',
    subtitle: 'Muscat, Barka, Seeb & other wilayats',
    prompt: 'هل التوصيل متوفر إلى مسقط وبركاء؟ وما رسوم التوصيل؟',
  },
  {
    id: 'damaged-item',
    title: 'Damaged item report',
    subtitle: 'Arabic complaint & review process',
    prompt: 'وصلني منتج تالف، كيف أقدم شكوى؟',
  },
  {
    id: 'wrong-item',
    title: 'Wrong item or return',
    subtitle: 'Return review & replacement guidance',
    prompt: 'I received the wrong item. How can I request a return or review?',
  },
  {
    id: 'bulk-hotel',
    title: 'Bulk hotel supply',
    subtitle: 'Recurring kitchen & banquet orders',
    prompt: 'I want to place a bulk order for a hotel. Can you guide me?',
  },
  {
    id: 'store-contact',
    title: 'Contact Wholesale Souq',
    subtitle: 'Speak directly with the store team',
    prompt: 'Can I speak to the Wholesale Souq team? Please share the store contact details.',
  },
];
