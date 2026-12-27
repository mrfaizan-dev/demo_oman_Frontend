import type { CartItem, PackTier, Product } from './wholesale-types';

export const DEFAULT_LOCAL_API_BASE = 'http://127.0.0.1:8800';
export const MAX_QUANTITY = 1000;
export const MAX_SCREENSHOT_BYTES = 8 * 1024 * 1024;
export const ALLOWED_SCREENSHOT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);
const ALLOWED_SCREENSHOT_EXT = /\.(jpe?g|png|webp|heic|heif)$/i;
const LOCAL_FRONTEND_PORTS = new Set(['3000', '3001', '5173', '5500', '8080']);

export function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export function validateBackendUrl(raw: string): { valid: boolean; normalized: string; error?: string } {
  const cleaned = normalizeBaseUrl(raw);
  if (!cleaned) {
    return { valid: false, normalized: '', error: 'Enter a valid http:// or https:// backend URL.' };
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, normalized: '', error: 'Only http:// and https:// URLs are supported.' };
    }
    if (!parsed.hostname) {
      return { valid: false, normalized: '', error: 'Backend URL must include a hostname.' };
    }
    return { valid: true, normalized: parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '')) };
  } catch {
    return { valid: false, normalized: '', error: 'That does not look like a valid URL.' };
  }
}

export function resolveApiBaseUrl(options?: {
  envUrl?: string;
  queryUrl?: string | null;
  storedUrl?: string | null;
  hostname?: string;
  port?: string;
  protocol?: string;
}): string {
  const candidates = [options?.queryUrl, options?.storedUrl, options?.envUrl];
  for (const candidate of candidates) {
    if (candidate && candidate.trim()) {
      const check = validateBackendUrl(candidate);
      if (check.valid) return check.normalized;
    }
  }

  const host = options?.hostname ?? '';
  const port = options?.port ?? '';
  const protocol = options?.protocol === 'https:' ? 'https:' : 'http:';
  if ((host === 'localhost' || host === '127.0.0.1') && LOCAL_FRONTEND_PORTS.has(port)) {
    return `${protocol}//${host}:8800`;
  }

  return DEFAULT_LOCAL_API_BASE;
}

export function safeHttpsUrl(value?: string | null): string {
  if (!value || typeof value !== 'string') return '';
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export function safeImageUrl(value?: string | null): string {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

export function formatOMR(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return 'Price to confirm';
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return 'Price to confirm';
  }
  return `${num.toFixed(3)} OMR`;
}

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(MAX_QUANTITY, Math.floor(value)));
}

export function isArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export function classifyPackTier(product: Pick<Product, 'name' | 'pack_size' | 'is_half_box' | 'unit'>): PackTier {
  const combined = `${product.name ?? ''} ${product.pack_size ?? ''} ${product.unit ?? ''}`.toLowerCase();

  // Check 1/5 box explicitly first so it is never lumped with full or half cartons.
  if (
    /\b1\s*\/\s*5\b/.test(combined) ||
    combined.includes('one fifth') ||
    combined.includes('fifth box') ||
    combined.includes('خمس')
  ) {
    return 'fifth';
  }

  if (
    product.is_half_box === true ||
    /\b1\s*\/\s*2\b/.test(combined) ||
    /\bhalf[\s-]*(box|carton|ctn|crate|pack|bag)?\b/.test(combined) ||
    combined.includes('نصف') ||
    combined.includes('نص كرتون') ||
    combined.includes('نص صندوق')
  ) {
    return 'half';
  }

  if (
    /\b(full\s*(carton|box|crate|ctn)|carton|ctn|box|crate|bag|sack|tray|kg|kilo)\b/.test(combined) ||
    combined.includes('كرتون') ||
    combined.includes('كيس') ||
    combined.includes('صندوق')
  ) {
    return 'full';
  }

  return 'standard';
}

export function getPackTierLabel(tier: PackTier): string {
  switch (tier) {
    case 'half':
      return 'Half carton / box';
    case 'fifth':
      return '1/5 box share';
    case 'full':
      return 'Full carton / pack';
    default:
      return 'Store pack';
  }
}

export function summarizeCartPackTiers(items: CartItem[]): {
  full: number;
  half: number;
  fifth: number;
  standard: number;
  totalUnits: number;
} {
  const summary = { full: 0, half: 0, fifth: 0, standard: 0, totalUnits: 0 };
  for (const item of items) {
    const tier = classifyPackTier(item.product);
    summary[tier] += item.quantity;
    summary.totalUnits += item.quantity;
  }
  return summary;
}

export function getAvailabilityMeta(available: boolean | null | undefined): {
  label: string;
  shortLabel: string;
  tone: 'confirm' | 'unavailable' | 'unknown';
} {
  if (available === true) {
    return {
      label: 'Listed available · confirm stock',
      shortLabel: 'Confirm stock',
      tone: 'confirm',
    };
  }
  if (available === false) {
    return {
      label: 'Marked unavailable in file',
      shortLabel: 'Unavailable',
      tone: 'unavailable',
    };
  }
  return {
    label: 'Availability confirmation needed',
    shortLabel: 'Pending check',
    tone: 'unknown',
  };
}

export function normalizeProduct(raw: Product): Product {
  return {
    id: String(raw.id ?? '').trim(),
    name: String(raw.name ?? 'Store product').trim(),
    price_omr: raw.price_omr ?? null,
    pack_size: raw.pack_size ?? null,
    category: raw.category ?? null,
    origin: raw.origin ?? null,
    is_half_box: Boolean(raw.is_half_box),
    available: typeof raw.available === 'boolean' ? raw.available : null,
    image_url: raw.image_url ?? null,
    product_url: raw.product_url ?? null,
    unit: raw.unit ?? null,
    description: raw.description ?? null,
  };
}

export function validateScreenshotFile(file: { name: string; type: string; size: number }): {
  valid: boolean;
  error?: string;
} {
  const typeValid = ALLOWED_SCREENSHOT_TYPES.has((file.type || '').toLowerCase());
  const extValid = ALLOWED_SCREENSHOT_EXT.test(file.name || '');
  if (!typeValid && !extValid) {
    return {
      valid: false,
      error: 'Choose a JPG, PNG, WebP, or HEIC screenshot image.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected image appears to be empty.',
    };
  }
  if (file.size > MAX_SCREENSHOT_BYTES) {
    return {
      valid: false,
      error: 'The image must be 8 MB or smaller.',
    };
  }
  return { valid: true };
}

/**
 * Ensures conversational replies never display raw JSON / dictionary blobs in chat.
 */
export function extractReadableAnswer(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        const parsed = JSON.parse(trimmed) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const textField = parsed.Answer ?? parsed.answer ?? parsed.message ?? parsed.reply ?? parsed.summary;
          if (typeof textField === 'string' && textField.trim()) {
            return textField.trim();
          }
          if (Array.isArray(parsed.Products) || Array.isArray(parsed.products)) {
            return 'Here are matching products from the Wholesale Souq catalogue.';
          }
        }
      } catch {
        // Not valid JSON; return plain text below.
      }
    }
    return trimmed;
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const textField = obj.Answer ?? obj.answer ?? obj.message ?? obj.reply;
    if (typeof textField === 'string' && textField.trim()) {
      return textField.trim();
    }
    return 'Here are the relevant details from the Wholesale Souq catalogue.';
  }
  return String(raw);
}

export function buildB2BEnquiryPrompt(input: {
  businessName: string;
  businessType: string;
  city: string;
  phone: string;
  frequency: string;
  notes: string;
}): string {
  const parts = [
    `I represent a ${input.businessType || 'restaurant/hotel'} (${input.businessName.trim()}) and need regular wholesale produce supply.`,
    `Delivery area: ${input.city.trim()}.`,
    input.frequency.trim() ? `Order frequency: ${input.frequency.trim()}.` : '',
    input.phone.trim() ? `Contact phone: ${input.phone.trim()}.` : '',
    input.notes.trim() ? `Products and requirements: ${input.notes.trim()}.` : '',
    'Please share how we can set up a wholesale supply enquiry and what additional details your team needs.',
  ];
  return parts.filter(Boolean).join(' ');
}

export function buildComplaintPrompt(input: {
  orderRef: string;
  issueType: string;
  productName: string;
  details: string;
  language: 'en' | 'ar';
}): string {
  if (input.language === 'ar') {
    const parts = [
      `أرغب في تقديم بلاغ بخصوص ${input.issueType}.`,
      input.orderRef.trim() ? `رقم الطلب أو المرجع: ${input.orderRef.trim()}.` : '',
      input.productName.trim() ? `المنتج: ${input.productName.trim()}.` : '',
      input.details.trim() ? `التفاصيل: ${input.details.trim()}.` : '',
      'كيف يمكن متابعة الشكوى أو طلب المراجعة مع فريق سوق الجملة؟',
    ];
    return parts.filter(Boolean).join(' ');
  }

  const parts = [
    `I would like to report an issue: ${input.issueType}.`,
    input.orderRef.trim() ? `Order reference: ${input.orderRef.trim()}.` : '',
    input.productName.trim() ? `Affected item: ${input.productName.trim()}.` : '',
    input.details.trim() ? `Details: ${input.details.trim()}.` : '',
    'How can I request a review or resolution from the Wholesale Souq team?',
  ];
  return parts.filter(Boolean).join(' ');
}

export function makeClientId(prefix = 'ws'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
