'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import type {
  BackendStatus,
  CartItem,
  ChatMessage,
  DraftResponse,
  OrderQuote,
  Product,
  ScreenshotItem,
} from '@/lib/wholesale-types';
import { createWholesaleClient, WholesaleApiError } from '@/lib/wholesale-api';
import {
  clampQuantity,
  classifyPackTier,
  DEFAULT_LOCAL_API_BASE,
  extractReadableAnswer,
  formatOMR,
  getAvailabilityMeta,
  getPackTierLabel,
  isArabicText,
  makeClientId,
  normalizeProduct,
  resolveApiBaseUrl,
  safeImageUrl,
  summarizeCartPackTiers,
  validateScreenshotFile,
} from '@/lib/wholesale-utils';
import { BackendModal } from './BackendModal';
import { FormattedAnswer } from './FormattedAnswer';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  LayoutGrid,
  Minus,
  MoreVertical,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  SendHorizontal,
  Settings2,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';

function formatBubbleTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function getWhatsAppPackLabel(product: Product): string {
  const tier = classifyPackTier(product);
  const rawPack = product.pack_size?.trim();
  if (rawPack) return rawPack;
  return getPackTierLabel(tier);
}

interface DarkProductBubbleCardProps {
  product: Product;
  cartQuantity: number;
  onAdd: (product: Product, qty: number) => void;
  onChangeQuantity: (productId: string, delta: number) => void;
}

function DarkProductBubbleCard({
  product,
  cartQuantity,
  onAdd,
  onChangeQuantity,
}: DarkProductBubbleCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const imageSrc = !imgFailed ? safeImageUrl(product.image_url) : '';
  const avail = getAvailabilityMeta(product.available);
  const packLabel = getWhatsAppPackLabel(product);

  return (
    <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#182229] p-2.5">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#202C33]">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <ShoppingBag className="h-5 w-5 text-[#8696A0]" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p
          dir="auto"
          className="line-clamp-2 text-[13.5px] font-medium leading-snug text-[#E9EDEF]"
        >
          {product.name}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]">
          <span className="tabular-nums font-semibold text-[#25D366]">
            {formatOMR(product.price_omr)}
          </span>
          <span className="text-[#8696A0]">· {packLabel}</span>
        </div>
        <p
          className={`mt-0.5 text-[10.5px] ${
            avail.tone === 'unavailable' ? 'text-[#F15C6D]' : 'text-[#8696A0]'
          }`}
        >
          {avail.label}
        </p>
      </div>

      <div className="shrink-0">
        {product.available === false ? (
          <span className="text-[11px] font-medium text-[#8696A0]">Unavailable</span>
        ) : cartQuantity > 0 ? (
          <div className="flex items-center gap-1 rounded-full bg-[#202C33] p-0.5">
            <button
              type="button"
              onClick={() => onChangeQuantity(product.id, -1)}
              aria-label={`Decrease ${product.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#E9EDEF] hover:bg-[#2A3942]"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-[20px] tabular-nums text-center text-[12.5px] font-semibold text-[#E9EDEF]">
              {cartQuantity}
            </span>
            <button
              type="button"
              onClick={() => onChangeQuantity(product.id, 1)}
              aria-label={`Increase ${product.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#25D366] hover:bg-[#2A3942]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAdd(product, 1)}
            className="rounded-full bg-[#00A884] px-3.5 py-1.5 text-[12px] font-semibold text-[#111B21] transition-colors hover:bg-[#06CF9C]"
          >
            Add
          </button>
        )}
      </div>
    </div>
  );
}

interface DarkQuoteBubbleProps {
  quote: OrderQuote;
}

function DarkQuoteBubble({ quote }: DarkQuoteBubbleProps) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#182229] p-3 text-[#E9EDEF]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <span className="text-[12.5px] font-semibold text-[#25D366]">Order Quote</span>
        {quote.city && <span className="text-[11.5px] text-[#8696A0]">{quote.city}</span>}
      </div>

      <div className="mt-2 space-y-1.5">
        {quote.items.map((item, idx) => (
          <div key={`${item.product_id ?? item.name}-${idx}`} className="flex items-baseline justify-between gap-2 text-[12.5px]">
            <span dir="auto" className="min-w-0 flex-1 text-[#E9EDEF]">
              <span dir="ltr" className="mr-1 tabular-nums text-[#8696A0]">
                {item.quantity} ×
              </span>
              {item.name}
            </span>
            <span className="shrink-0 tabular-nums font-medium text-[#E9EDEF]">
              {formatOMR(item.line_total_omr)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2 text-[12.5px]">
        <div className="flex justify-between text-[#AEBAC1]">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatOMR(quote.subtotal_omr)}</span>
        </div>
        <div className="flex justify-between text-[#AEBAC1]">
          <span>Delivery</span>
          <span className="tabular-nums">
            {quote.delivery_fee_omr === null || quote.delivery_fee_omr === undefined
              ? 'To confirm'
              : formatOMR(quote.delivery_fee_omr)}
          </span>
        </div>
        {quote.grand_total_omr !== null && quote.grand_total_omr !== undefined && (
          <div className="flex justify-between pt-1 text-[13.5px] font-semibold text-[#25D366]">
            <span>Total</span>
            <span className="tabular-nums">{formatOMR(quote.grand_total_omr)}</span>
          </div>
        )}
      </div>

      {(quote.delivery_note || quote.price_note || quote.availability_note) && (
        <p className="mt-2 border-t border-white/10 pt-2 text-[11px] leading-relaxed text-[#8696A0]">
          {[quote.delivery_note, quote.price_note, quote.availability_note]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </div>
  );
}

interface DarkScreenshotRowProps {
  item: ScreenshotItem;
  onAddConfirmed: (product: Product, qty: number) => void;
}

function DarkScreenshotRow({ item, onAddConfirmed }: DarkScreenshotRowProps) {
  const matches = Array.isArray(item.catalogue_matches) ? item.catalogue_matches : [];
  const [selectedId, setSelectedId] = useState<string>(matches[0]?.id ?? '');
  const [qty, setQty] = useState<number>(clampQuantity(Number(item.quantity) || 1));
  const [confirmed, setConfirmed] = useState(false);

  const selectedProduct = matches.find((m) => m.id === selectedId) ?? matches[0];

  return (
    <div className="rounded-lg border border-white/10 bg-[#182229] p-2.5 text-[#E9EDEF]">
      <p dir="auto" className="text-[12.5px] font-medium text-[#E9EDEF]">
        {item.screenshot_product_text || 'Unlabeled row'}
      </p>
      {item.pack_size && (
        <p className="mt-0.5 text-[11px] text-[#8696A0]">Detected pack: {item.pack_size}</p>
      )}
      {matches.length > 0 && selectedProduct ? (
        <div className="mt-2 space-y-2">
          {matches.length > 1 && (
            <select
              value={selectedProduct.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-md bg-[#2A3942] px-2.5 py-1.5 text-[12px] text-[#E9EDEF] focus:outline-none"
            >
              {matches.map((match) => (
                <option key={match.id} value={match.id}>
                  {match.name} — {formatOMR(match.price_omr)}
                </option>
              ))}
            </select>
          )}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 text-[11.5px]">
              <span dir="auto" className="block truncate text-[#D1D7DB]">
                {selectedProduct.name}
              </span>
              <span className="tabular-nums font-semibold text-[#25D366]">
                {formatOMR(selectedProduct.price_omr)}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <div className="flex items-center rounded-full bg-[#202C33] p-0.5">
                <button
                  type="button"
                  onClick={() => setQty((q) => clampQuantity(q - 1))}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[#E9EDEF]"
                >
                  <Minus className="h-3 w-3" aria-hidden="true" />
                </button>
                <span className="min-w-[18px] tabular-nums text-center text-[11.5px]">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => clampQuantity(q + 1))}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[#25D366]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                disabled={confirmed || selectedProduct.available === false}
                onClick={() => {
                  onAddConfirmed(selectedProduct, qty);
                  setConfirmed(true);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
                  confirmed
                    ? 'bg-[#005C4B] text-[#E9EDEF]'
                    : 'bg-[#00A884] text-[#111B21]'
                }`}
              >
                {confirmed ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Added
                  </>
                ) : (
                  'Add'
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-[11px] text-[#8696A0]">
          No exact match found in catalogue.
        </p>
      )}
    </div>
  );
}

export function WhatsAppPage() {
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(
    process.env.NEXT_PUBLIC_WHOLESALE_API_BASE_URL?.trim().replace(/\/+$/, '') ||
      DEFAULT_LOCAL_API_BASE
  );
  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    state: 'checking',
    baseUrl:
      process.env.NEXT_PUBLIC_WHOLESALE_API_BASE_URL?.trim().replace(/\/+$/, '') ||
      DEFAULT_LOCAL_API_BASE,
    healthOk: false,
    llmConfigured: false,
    catalogueAvailable: false,
    catalogueCount: null,
    catalogueError: null,
    screenshotEnabled: false,
    errorMessage: null,
    lastCheckedAt: null,
  });

  const [threadId, setThreadId] = useState<string>(() => makeClientId('wa-thread'));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [busy, setBusy] = useState(false);

  // In-chat search & menu
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [backendModalOpen, setBackendModalOpen] = useState(false);

  // Draft sheet state
  const [draftOpen, setDraftOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [city, setCity] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [latestQuote, setLatestQuote] = useState<OrderQuote | null>(null);
  const [draftResult, setDraftResult] = useState<DraftResponse | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const client = useMemo(() => createWholesaleClient(apiBaseUrl), [apiBaseUrl]);

  const cartMap = useMemo(() => {
    const map = new Map<string, CartItem>();
    for (const item of cartItems) map.set(item.product.id, item);
    return map;
  }, [cartItems]);

  const tierSummary = useMemo(() => summarizeCartPackTiers(cartItems), [cartItems]);

  const probeBackend = useCallback(async (urlToUse: string): Promise<BackendStatus> => {
    const probeClient = createWholesaleClient(urlToUse);
    try {
      const health = await probeClient.getHealth();
      const [catalogueRes, infoRes] = await Promise.allSettled([
        probeClient.getCatalogueStatus(),
        probeClient.getDemoInfo(),
      ]);
      const catalogueAvailable =
        catalogueRes.status === 'fulfilled' && Boolean(catalogueRes.value.available);
      const catalogueCount =
        catalogueRes.status === 'fulfilled' &&
        typeof catalogueRes.value.product_count === 'number'
          ? catalogueRes.value.product_count
          : null;
      const screenshotEnabled =
        infoRes.status === 'fulfilled' && Boolean(infoRes.value.screenshot_ocr_configured);

      return {
        state: catalogueAvailable ? 'online' : 'degraded',
        baseUrl: probeClient.baseUrl,
        healthOk: true,
        llmConfigured: Boolean(health.llm_configured),
        catalogueAvailable,
        catalogueCount,
        catalogueError: catalogueAvailable ? null : 'Catalogue needs attention',
        screenshotEnabled,
        errorMessage: null,
        lastCheckedAt: new Date().toISOString(),
      };
    } catch (err) {
      return {
        state: 'offline',
        baseUrl: probeClient.baseUrl,
        healthOk: false,
        llmConfigured: false,
        catalogueAvailable: false,
        catalogueCount: null,
        catalogueError: null,
        screenshotEnabled: false,
        errorMessage:
          err instanceof Error
            ? err.message
            : `Cannot reach backend at ${probeClient.baseUrl}.`,
        lastCheckedAt: new Date().toISOString(),
      };
    }
  }, []);

  const checkBackendStatus = useCallback(
    async (targetUrl?: string) => {
      const urlToUse = targetUrl || apiBaseUrl;
      setBackendStatus((prev) => ({
        ...prev,
        baseUrl: urlToUse,
        state: 'checking',
        errorMessage: null,
      }));
      const nextStatus = await probeBackend(urlToUse);
      setBackendStatus(nextStatus);
    },
    [apiBaseUrl, probeBackend]
  );

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const resolved = resolveApiBaseUrl({
      envUrl: process.env.NEXT_PUBLIC_WHOLESALE_API_BASE_URL,
      queryUrl: params.get('api'),
      hostname: window.location.hostname,
      port: window.location.port,
      protocol: window.location.protocol,
    });
    void probeBackend(resolved).then((nextStatus) => {
      if (!active) return;
      setApiBaseUrl(resolved);
      setBackendStatus(nextStatus);
    });
    return () => {
      active = false;
    };
  }, [probeBackend]);

  useEffect(() => {
    if (messages.length === 0 && !busy) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, busy]);

  const appendMessage = useCallback((message: Omit<ChatMessage, 'id' | 'createdAt'>) => {
    setMessages((prev) => [
      ...prev,
      {
        ...message,
        id: makeClientId('wa-msg'),
        createdAt: new Date().toISOString(),
      },
    ]);
  }, []);

  const invalidateQuote = useCallback(() => {
    setLatestQuote(null);
    setDraftResult(null);
    setDraftError(null);
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, qty = 1) => {
      const normalized = normalizeProduct(product);
      if (!normalized.id || normalized.available === false) return;
      setCartItems((prev) => {
        const idx = prev.findIndex((i) => i.product.id === normalized.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            product: normalized,
            quantity: clampQuantity(updated[idx].quantity + qty),
          };
          return updated;
        }
        return [...prev, { product: normalized, quantity: clampQuantity(qty) }];
      });
      invalidateQuote();
      showToast('Added to order draft');
    },
    [invalidateQuote, showToast]
  );

  const handleChangeQuantity = useCallback(
    (productId: string, delta: number) => {
      setCartItems((prev) =>
        prev
          .map((item) =>
            item.product.id === productId
              ? { ...item, quantity: item.quantity + delta }
              : item
          )
          .filter((item) => item.quantity > 0)
          .map((item) => ({ ...item, quantity: clampQuantity(item.quantity) }))
      );
      invalidateQuote();
    },
    [invalidateQuote]
  );

  const handleRemoveItem = useCallback(
    (productId: string) => {
      setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
      invalidateQuote();
    },
    [invalidateQuote]
  );

  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || busy) return;
      setInputValue('');
      setBusy(true);
      appendMessage({ role: 'user', kind: 'text', text });

      try {
        const task = await client.sendChat(text, threadId);
        const taskId = task.Task_ID || task.task_id;
        if (!taskId) {
          throw new WholesaleApiError(
            'Backend did not return a valid task identifier.',
            `${client.baseUrl}/chat`
          );
        }
        const result = await client.pollChatResult(taskId);
        const cleanText =
          extractReadableAnswer(result.Answer ?? result.answer) ||
          'Here are the details from the store catalogue.';
        const rawProducts = Array.isArray(result.Products)
          ? result.Products
          : Array.isArray(result.products)
            ? result.products
            : [];
        const products = rawProducts.map(normalizeProduct);
        const quote = result.Quote ?? result.quote ?? undefined;

        appendMessage({
          role: 'assistant',
          kind: products.length ? 'products' : quote ? 'quote' : 'text',
          text: cleanText,
          products: products.length ? products : undefined,
          quote: quote || undefined,
        });
      } catch (err) {
        appendMessage({
          role: 'assistant',
          kind: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Could not reach the Wholesale Souq backend.',
        });
      } finally {
        setBusy(false);
      }
    },
    [appendMessage, busy, client, threadId]
  );

  const handleUploadScreenshot = useCallback(
    async (file: File) => {
      const check = validateScreenshotFile(file);
      if (!check.valid) {
        showToast(check.error || 'Choose a valid image file.');
        return;
      }
      if (busy) return;
      setBusy(true);
      appendMessage({
        role: 'user',
        kind: 'text',
        text: `Screenshot attached: ${file.name}`,
      });

      try {
        const result = await client.parseScreenshot(file);
        appendMessage({
          role: 'assistant',
          kind: 'screenshot',
          text: 'Confirm each matched item and quantity below before adding to your order.',
          screenshotResult: result,
          screenshotFileName: file.name,
        });
      } catch (err) {
        appendMessage({
          role: 'assistant',
          kind: 'error',
          text: err instanceof Error ? err.message : 'Screenshot reading failed.',
        });
      } finally {
        setBusy(false);
      }
    },
    [appendMessage, busy, client, showToast]
  );

  const handleCalculateQuote = useCallback(async () => {
    if (!cartItems.length || busy) return;
    setBusy(true);
    setQuoteBusy(true);
    setDraftError(null);
    setDraftResult(null);
    try {
      const response = await client.createQuote({
        items: cartItems.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        city: city.trim(),
      });
      setLatestQuote(response.quote);
      appendMessage({
        role: 'assistant',
        kind: 'quote',
        text: 'Calculated your updated order quote.',
        quote: response.quote,
      });
      showToast('Quote updated');
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : 'Quote calculation failed.');
    } finally {
      setQuoteBusy(false);
      setBusy(false);
    }
  }, [appendMessage, busy, cartItems, city, client, showToast]);

  const handlePrepareDraft = useCallback(async () => {
    if (!cartItems.length || !latestQuote || busy) return;
    setBusy(true);
    setDraftBusy(true);
    setDraftError(null);
    try {
      const response = await client.createDraft({
        items: cartItems.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        city: city.trim(),
        customer_name: customerName.trim() || null,
        phone: customerPhone.trim() || null,
      });
      setDraftResult(response);
      appendMessage({
        role: 'assistant',
        kind: 'text',
        text: `Draft prepared (${response.draft_id}). Please confirm final stock and delivery with the store.`,
      });
      setDraftOpen(false);
      showToast(`Draft ${response.draft_id} ready`);
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : 'Could not prepare draft.');
    } finally {
      setDraftBusy(false);
      setBusy(false);
    }
  }, [appendMessage, busy, cartItems, city, client, customerName, customerPhone, latestQuote, showToast]);

  const handleNewChat = useCallback(() => {
    setThreadId(makeClientId('wa-thread'));
    setMessages([]);
    setMenuOpen(false);
    showToast('Started a fresh chat');
  }, [showToast]);

  const handleApplyBaseUrl = useCallback(
    (nextUrl: string) => {
      setApiBaseUrl(nextUrl);
      setBackendModalOpen(false);
      void checkBackendStatus(nextUrl);
    },
    [checkBackendStatus]
  );

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (msg) =>
        msg.text.toLowerCase().includes(q) ||
        msg.products?.some((p) => p.name.toLowerCase().includes(q))
    );
  }, [messages, searchQuery]);

  const subtitle = busy
    ? 'typing…'
    : backendStatus.state === 'online'
      ? 'online'
      : backendStatus.state === 'degraded'
        ? 'limited mode'
        : backendStatus.state === 'checking'
          ? 'connecting…'
          : 'offline';

  return (
    <div className="flex h-dvh w-full items-center justify-center bg-[#070E12]">
      {/* Pure mobile WhatsApp chat shell (no sidebar, no chat list, no extra chrome) */}
      <div className="relative flex h-dvh w-full max-w-[460px] flex-col overflow-hidden bg-[#0B141A] text-[#E9EDEF] sm:border-x sm:border-white/5 sm:shadow-[0_0_60px_rgba(0,0,0,0.65)]">
        {/* Authentic WhatsApp Dark Chat Header */}
        <header className="relative z-20 flex h-[60px] shrink-0 items-center justify-between gap-2 bg-[#202C33] px-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link
              href="/"
              aria-label="Back to Order Desk"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#AEBAC1] transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>

            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-white/10">
              <img
                src="/assets/store-avatar.png"
                alt="سوق الجملة للخضروات والفواكة"
                className="h-full w-full scale-[1.08] object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <h1
                dir="rtl"
                className="font-arabic truncate text-left text-[15.5px] font-medium leading-tight text-[#E9EDEF]"
              >
                سوق الجملة للخضروات والفواكة
              </h1>
              <p
                className={`truncate text-[12px] leading-tight ${
                  busy
                    ? 'text-[#00A884]'
                    : backendStatus.state === 'online'
                      ? 'text-[#8696A0]'
                      : backendStatus.state === 'offline'
                        ? 'text-[#F1A36D]'
                        : 'text-[#8696A0]'
                }`}
              >
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                setSearchQuery('');
              }}
              aria-label="Search messages"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#AEBAC1] transition-colors hover:bg-white/10 hover:text-white"
            >
              <Search className="h-[19px] w-[19px]" aria-hidden="true" />
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Chat options"
                aria-expanded={menuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#AEBAC1] transition-colors hover:bg-white/10 hover:text-white"
              >
                <MoreVertical className="h-[19px] w-[19px]" aria-hidden="true" />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-11 z-40 w-52 overflow-hidden rounded-lg bg-[#233138] py-1.5 shadow-2xl ring-1 ring-white/10"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDraftOpen(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] text-[#E9EDEF] hover:bg-[#182229]"
                    >
                      <ShoppingBag className="h-4 w-4 text-[#00A884]" aria-hidden="true" />
                      <span>Order draft ({tierSummary.totalUnits})</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNewChat}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] text-[#E9EDEF] hover:bg-[#182229]"
                    >
                      <RotateCcw className="h-4 w-4 text-[#AEBAC1]" aria-hidden="true" />
                      <span>New chat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBackendModalOpen(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] text-[#E9EDEF] hover:bg-[#182229]"
                    >
                      <Settings2 className="h-4 w-4 text-[#AEBAC1]" aria-hidden="true" />
                      <span>Backend URL</span>
                    </button>
                    <div className="my-1 border-t border-white/10" />
                    <Link
                      href="/store"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] text-[#E9EDEF] hover:bg-[#182229]"
                    >
                      <Store className="h-4 w-4 text-[#AEBAC1]" aria-hidden="true" />
                      <span>Storefront</span>
                    </Link>
                    <Link
                      href="/"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] text-[#E9EDEF] hover:bg-[#182229]"
                    >
                      <LayoutGrid className="h-4 w-4 text-[#AEBAC1]" aria-hidden="true" />
                      <span>Full Order Desk</span>
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Optional in-chat search strip */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden border-b border-white/10 bg-[#111B21] px-3 py-2"
            >
              <div className="flex items-center gap-2 rounded-lg bg-[#202C33] px-3 py-1.5">
                <Search className="h-4 w-4 text-[#8696A0]" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search messages or products…"
                  autoFocus
                  className="flex-1 bg-transparent text-[13.5px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  aria-label="Close search"
                  className="text-[#8696A0] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle WhatsApp dark doodle-inspired wallpaper chat area */}
        <main
          aria-live="polite"
          className="souq-scroll relative flex-1 overflow-y-auto px-3 py-4"
          style={{
            backgroundColor: '#0B141A',
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.032) 1.2px, transparent 1.2px), radial-gradient(rgba(255,255,255,0.022) 1.2px, transparent 1.2px)',
            backgroundSize: '34px 34px',
            backgroundPosition: '0 0, 17px 17px',
          }}
        >
          <div className="flex min-h-full flex-col justify-end gap-2.5">
            {/* Day pill */}
            <div className="flex justify-center">
              <span className="rounded-lg bg-[#182229] px-3 py-1 text-[11.5px] font-medium text-[#8696A0] shadow-sm">
                Today
              </span>
            </div>

            {/* Quiet status notice matching WhatsApp info strip */}
            <div className="mx-auto max-w-[340px] rounded-lg bg-[#182229]/95 px-3.5 py-2 text-center text-[11.5px] leading-relaxed text-[#FFD279]/90 shadow-sm">
              {backendStatus.state === 'online'
                ? `Connected to Wholesale Souq backend (${backendStatus.catalogueCount ?? 0} catalogue items). Confirm final stock and delivery with the store.`
                : backendStatus.state === 'checking'
                  ? 'Connecting to Wholesale Souq backend…'
                  : 'Backend is currently offline. Tap the menu icon (⋮) → Backend URL to connect FastAPI.'}
            </div>

            {/* Chat messages */}
            {visibleMessages.map((msg) => {
              const isUser = msg.role === 'user';
              const rtl = isArabicText(msg.text);
              const time = formatBubbleTime(msg.createdAt);

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-lg px-3 py-2 shadow-sm ${
                      isUser
                        ? 'rounded-tr-none bg-[#005C4B] text-[#E9EDEF]'
                        : msg.kind === 'error'
                          ? 'rounded-tl-none border border-[#F15C6D]/30 bg-[#2C1E21] text-[#FFB8C1]'
                          : 'rounded-tl-none bg-[#202C33] text-[#E9EDEF]'
                    }`}
                  >
                    {msg.text &&
                      (isUser || msg.kind === 'error' ? (
                        <p
                          dir={rtl ? 'rtl' : 'ltr'}
                          className="whitespace-pre-wrap break-words text-[14.2px] leading-[1.42]"
                        >
                          {msg.text}
                        </p>
                      ) : (
                        <FormattedAnswer text={msg.text} rtl={rtl} variant="dark" />
                      ))}

                    {msg.products && msg.products.length > 0 && (
                      <div className="mt-2.5 space-y-2">
                        {msg.products.map((product) => (
                          <DarkProductBubbleCard
                            key={product.id || product.name}
                            product={product}
                            cartQuantity={cartMap.get(product.id)?.quantity ?? 0}
                            onAdd={handleAddToCart}
                            onChangeQuantity={handleChangeQuantity}
                          />
                        ))}
                      </div>
                    )}

                    {msg.quote && (
                      <div className="mt-2.5">
                        <DarkQuoteBubble quote={msg.quote} />
                      </div>
                    )}

                    {msg.screenshotResult &&
                      Array.isArray(msg.screenshotResult.items) &&
                      msg.screenshotResult.items.length > 0 && (
                        <div className="mt-2.5 space-y-2">
                          {msg.screenshotResult.items.map((item, idx) => (
                            <DarkScreenshotRow
                              key={`${item.screenshot_product_text ?? 'row'}-${idx}`}
                              item={item}
                              onAddConfirmed={handleAddToCart}
                            />
                          ))}
                        </div>
                      )}

                    <div className="mt-1 flex items-center justify-end gap-1">
                      <span className="text-[10.5px] leading-none text-[#8696A0]">
                        {time}
                      </span>
                      {isUser && (
                        <CheckCheck className="h-3.5 w-3.5 text-[#53BDEB]" aria-hidden="true" />
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {busy && (
              <div className="flex items-start">
                <div className="flex items-center gap-1.5 rounded-lg rounded-tl-none bg-[#202C33] px-3.5 py-2.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8696A0] [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8696A0] [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8696A0]" />
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>
        </main>

        {/* Minimal inline order draft bar only when cart has items */}
        <AnimatePresence>
          {tierSummary.totalUnits > 0 && !draftOpen && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={() => setDraftOpen(true)}
              className="flex shrink-0 items-center justify-between border-t border-white/10 bg-[#182229] px-4 py-2 text-left text-[13px] transition-colors hover:bg-[#1F2C34]"
            >
              <span className="inline-flex items-center gap-2 font-medium text-[#E9EDEF]">
                <ShoppingBag className="h-4 w-4 text-[#00A884]" aria-hidden="true" />
                Order draft · {tierSummary.totalUnits} unit
                {tierSummary.totalUnits === 1 ? '' : 's'}
              </span>
              <span className="font-semibold text-[#25D366]">View & Quote</span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Authentic WhatsApp Dark Bottom Composer */}
        <footer className="relative z-20 flex shrink-0 items-center gap-2 bg-[#202C33] px-2.5 py-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUploadScreenshot(file);
              e.target.value = '';
            }}
          />

          <div className="flex min-h-[44px] flex-1 items-center gap-1 rounded-full bg-[#2A3942] px-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach order screenshot"
              title="Upload order screenshot"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#8696A0] transition-colors hover:bg-white/10 hover:text-[#E9EDEF] disabled:opacity-40"
            >
              <Paperclip className="h-[19px] w-[19px] -rotate-45" aria-hidden="true" />
            </button>

            <input
              type="text"
              value={inputValue}
              dir={isArabicText(inputValue) ? 'rtl' : 'auto'}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSendMessage(inputValue);
                }
              }}
              placeholder="Type a message"
              className="h-10 min-w-0 flex-1 bg-transparent px-1.5 text-[15px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={busy || !inputValue.trim()}
            onClick={() => void handleSendMessage(inputValue)}
            aria-label="Send message"
            className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-[#00A884] text-[#111B21] transition-colors hover:bg-[#06CF9C] disabled:bg-[#2A3942] disabled:text-[#8696A0]"
          >
            <SendHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
        </footer>

        {/* Dark WhatsApp-styled Order Draft Bottom Sheet */}
        <AnimatePresence>
          {draftOpen && (
            <div className="absolute inset-0 z-30 flex flex-col justify-end">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDraftOpen(false)}
                className="absolute inset-0 bg-black/55"
              />
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 flex max-h-[82%] flex-col rounded-t-2xl bg-[#111B21] text-[#E9EDEF] shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <div>
                    <h2 className="text-[15.5px] font-semibold">Order Draft</h2>
                    <p className="text-[12px] text-[#8696A0]">
                      {tierSummary.totalUnits} unit{tierSummary.totalUnits === 1 ? '' : 's'}
                      {tierSummary.full > 0 ? ` · ${tierSummary.full} full` : ''}
                      {tierSummary.half > 0 ? ` · ${tierSummary.half} half` : ''}
                      {tierSummary.fifth > 0 ? ` · ${tierSummary.fifth} 1/5` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraftOpen(false)}
                    aria-label="Close order draft"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#AEBAC1] hover:bg-white/10"
                  >
                    <X className="h-4.5 w-4.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="souq-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3">
                  {cartItems.length === 0 ? (
                    <p className="py-8 text-center text-[13.5px] text-[#8696A0]">
                      Ask for fruits or vegetables in chat, then tap Add on any product card.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-2">
                        {cartItems.map((item) => (
                          <div
                            key={item.product.id}
                            className="flex items-center gap-2.5 rounded-lg bg-[#202C33] p-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p dir="auto" className="truncate text-[13.5px] font-medium">
                                {item.product.name}
                              </p>
                              <p className="text-[12px] text-[#25D366] tabular-nums">
                                {formatOMR(item.product.price_omr)}
                                <span className="text-[#8696A0]">
                                  {' '}· {getWhatsAppPackLabel(item.product)}
                                </span>
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleChangeQuantity(item.product.id, -1)}
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2A3942]"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-[20px] tabular-nums text-center text-[13px]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleChangeQuantity(item.product.id, 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2A3942] text-[#25D366]"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(item.product.id)}
                                aria-label={`Remove ${item.product.name}`}
                                className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full text-[#8696A0] hover:text-[#F15C6D]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2 border-t border-white/10 pt-3">
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => {
                            setCity(e.target.value);
                            invalidateQuote();
                          }}
                          placeholder="Delivery city / area (e.g. Muscat, Seeb)"
                          className="w-full rounded-lg bg-[#2A3942] px-3 py-2 text-[13.5px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:outline-none"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="Name (optional)"
                            className="w-full rounded-lg bg-[#2A3942] px-3 py-2 text-[13.5px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:outline-none"
                          />
                          <input
                            type="tel"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="Phone (optional)"
                            className="w-full rounded-lg bg-[#2A3942] px-3 py-2 text-[13.5px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:outline-none"
                          />
                        </div>
                      </div>

                      {latestQuote && <DarkQuoteBubble quote={latestQuote} />}

                      {draftResult && (
                        <div className="rounded-lg bg-[#005C4B]/40 p-2.5 text-[12.5px] text-[#E9EDEF]">
                          Draft ready: <span className="font-semibold">{draftResult.draft_id}</span>
                        </div>
                      )}

                      {draftError && (
                        <p className="rounded-lg bg-[#2C1E21] px-3 py-2 text-[12.5px] text-[#FFB8C1]">
                          {draftError}
                        </p>
                      )}
                    </>
                  )}
                </div>

                {cartItems.length > 0 && (
                  <div className="flex gap-2 border-t border-white/10 p-3">
                    <button
                      type="button"
                      disabled={busy || quoteBusy}
                      onClick={() => void handleCalculateQuote()}
                      className="flex-1 rounded-full bg-[#2A3942] py-2.5 text-[13.5px] font-semibold text-[#E9EDEF] transition-colors hover:bg-[#374852] disabled:opacity-50"
                    >
                      {quoteBusy ? 'Calculating…' : 'Calculate quote'}
                    </button>
                    <button
                      type="button"
                      disabled={busy || draftBusy || !latestQuote}
                      onClick={() => void handlePrepareDraft()}
                      className="flex-1 rounded-full bg-[#00A884] py-2.5 text-[13.5px] font-semibold text-[#111B21] transition-colors hover:bg-[#06CF9C] disabled:opacity-45"
                    >
                      {draftBusy ? 'Preparing…' : 'Prepare draft'}
                    </button>
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Status toast scoped inside mobile frame */}
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute left-1/2 top-[70px] z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#233138] px-4 py-1.5 text-[12.5px] font-medium text-[#E9EDEF] shadow-lg ring-1 ring-white/10"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        <BackendModal
          open={backendModalOpen}
          onClose={() => setBackendModalOpen(false)}
          status={backendStatus}
          onApplyBaseUrl={handleApplyBaseUrl}
          onRetry={() => void checkBackendStatus()}
        />
      </div>
    </div>
  );
}
