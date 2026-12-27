import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildB2BEnquiryPrompt,
  buildComplaintPrompt,
  clampQuantity,
  classifyPackTier,
  extractReadableAnswer,
  formatOMR,
  getAvailabilityMeta,
  isArabicText,
  resolveApiBaseUrl,
  safeHttpsUrl,
  summarizeCartPackTiers,
  validateBackendUrl,
  validateScreenshotFile,
} from './wholesale-utils';

test('formatOMR formats 3-decimal Omani Rials and handles missing values', () => {
  assert.equal(formatOMR(4.5), '4.500 OMR');
  assert.equal(formatOMR('2.9'), '2.900 OMR');
  assert.equal(formatOMR(0), '0.000 OMR');
  assert.equal(formatOMR(null), 'Price to confirm');
  assert.equal(formatOMR('not-a-number'), 'Price to confirm');
});

test('validateBackendUrl allows http/https and rejects unsafe schemes', () => {
  assert.equal(validateBackendUrl('http://127.0.0.1:8800/').valid, true);
  assert.equal(validateBackendUrl('http://127.0.0.1:8800/').normalized, 'http://127.0.0.1:8800');
  assert.equal(validateBackendUrl('https://api.example.com/v1/').normalized, 'https://api.example.com/v1');
  assert.equal(validateBackendUrl('javascript:alert(1)').valid, false);
  assert.equal(validateBackendUrl('data:text/html,hi').valid, false);
  assert.equal(validateBackendUrl('').valid, false);
});

test('resolveApiBaseUrl prioritizes query, stored, env, then local port 8800', () => {
  assert.equal(
    resolveApiBaseUrl({
      queryUrl: 'https://tunnel.example.com/',
      storedUrl: 'https://stored.example.com',
      envUrl: 'https://env.example.com',
      hostname: 'localhost',
      port: '3000',
    }),
    'https://tunnel.example.com'
  );
  assert.equal(
    resolveApiBaseUrl({
      queryUrl: 'javascript:bad',
      hostname: '127.0.0.1',
      port: '3000',
      protocol: 'http:',
    }),
    'http://127.0.0.1:8800'
  );
});

test('safeHttpsUrl blocks non-https links', () => {
  assert.equal(safeHttpsUrl('https://store.example.com/item'), 'https://store.example.com/item');
  assert.equal(safeHttpsUrl('http://store.example.com/item'), '');
  assert.equal(safeHttpsUrl('javascript:void(0)'), '');
});

test('classifyPackTier distinguishes 1/5 box, half carton, and full carton', () => {
  assert.equal(classifyPackTier({ name: 'Strawberries 1/5 Box', pack_size: '1/5 box' }), 'fifth');
  assert.equal(classifyPackTier({ name: 'طماطم خمس كرتون', pack_size: '' }), 'fifth');
  assert.equal(classifyPackTier({ name: 'Apples Royal Gala', pack_size: 'Half box 9kg', is_half_box: true }), 'half');
  assert.equal(classifyPackTier({ name: 'برتقال نصف كرتون', pack_size: '' }), 'half');
  assert.equal(classifyPackTier({ name: 'Bananas Cavendish', pack_size: 'Full carton 13kg' }), 'full');
  assert.equal(classifyPackTier({ name: 'Onion Red Bag', pack_size: '5kg bag' }), 'full');
  assert.equal(classifyPackTier({ name: 'Seasonal Produce Item', pack_size: '' }), 'standard');
});

test('summarizeCartPackTiers aggregates unit counts accurately', () => {
  const summary = summarizeCartPackTiers([
    { product: { id: '1', name: 'Apples Full Carton', price_omr: 5, pack_size: 'Carton' }, quantity: 2 },
    { product: { id: '2', name: 'Grapes Half Box', price_omr: 3, is_half_box: true }, quantity: 1 },
    { product: { id: '3', name: 'Berries 1/5 Box', price_omr: 2, pack_size: '1/5 box' }, quantity: 3 },
  ]);
  assert.deepEqual(summary, { full: 2, half: 1, fifth: 3, standard: 0, totalUnits: 6 });
});

test('getAvailabilityMeta returns non-hue-only text statuses', () => {
  assert.equal(getAvailabilityMeta(true).tone, 'confirm');
  assert.equal(getAvailabilityMeta(false).tone, 'unavailable');
  assert.equal(getAvailabilityMeta(null).tone, 'unknown');
});

test('extractReadableAnswer unwraps accidental JSON strings into natural text', () => {
  assert.equal(extractReadableAnswer('Hello, here are our apples.'), 'Hello, here are our apples.');
  assert.equal(
    extractReadableAnswer('{"Answer":"We have Red Delicious and Gala apples.","Products":[]}'),
    'We have Red Delicious and Gala apples.'
  );
  assert.equal(
    extractReadableAnswer('{"Products":[{"id":"1"}]}'),
    'Here are matching products from the Wholesale Souq catalogue.'
  );
  assert.equal(extractReadableAnswer({ answer: 'Direct object answer' }), 'Direct object answer');
});

test('isArabicText detects Arabic script accurately', () => {
  assert.equal(isArabicText('السلام عليكم'), true);
  assert.equal(isArabicText('Show me apples'), false);
});

test('clampQuantity enforces 1..1000 range', () => {
  assert.equal(clampQuantity(0), 1);
  assert.equal(clampQuantity(-5), 1);
  assert.equal(clampQuantity(2.9), 2);
  assert.equal(clampQuantity(5000), 1000);
});

test('validateScreenshotFile checks mime/ext and 8MB limit', () => {
  assert.equal(validateScreenshotFile({ name: 'order.png', type: 'image/png', size: 1024 }).valid, true);
  assert.equal(validateScreenshotFile({ name: 'photo.heic', type: '', size: 2048 }).valid, true);
  assert.equal(validateScreenshotFile({ name: 'notes.pdf', type: 'application/pdf', size: 1024 }).valid, false);
  assert.equal(validateScreenshotFile({ name: 'huge.jpg', type: 'image/jpeg', size: 9 * 1024 * 1024 }).valid, false);
  assert.equal(validateScreenshotFile({ name: 'empty.jpg', type: 'image/jpeg', size: 0 }).valid, false);
});

test('prompt builders generate clear English and Arabic enquiries', () => {
  const b2b = buildB2BEnquiryPrompt({
    businessName: 'Al Bustan Kitchen',
    businessType: 'Hotel',
    city: 'Muscat',
    phone: '+96890000000',
    frequency: '3x weekly',
    notes: 'Tomatoes and leafy greens',
  });
  assert.match(b2b, /Al Bustan Kitchen/);
  assert.match(b2b, /Muscat/);

  const complaintAr = buildComplaintPrompt({
    orderRef: 'WS-104',
    issueType: 'منتج تالف',
    productName: 'طماطم',
    details: 'الصندوق متضرر',
    language: 'ar',
  });
  assert.match(complaintAr, /WS-104/);
  assert.match(complaintAr, /منتج تالف/);
});
