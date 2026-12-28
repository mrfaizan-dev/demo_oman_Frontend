'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  BackendStatus,
  CartItem,
  ChatMessage,
  DraftResponse,
  OrderQuote,
  Product,
  ScreenshotParseResponse,
  WorkspaceTab,
} from '@/lib/wholesale-types';
import { createWholesaleClient, WholesaleApiError } from '@/lib/wholesale-api';
import {
  clampQuantity,
  DEFAULT_LOCAL_API_BASE,
  extractReadableAnswer,
  makeClientId,
  normalizeProduct,
  resolveApiBaseUrl,
  validateScreenshotFile,
} from '@/lib/wholesale-utils';
import { TopNav } from './TopNav';
import { OrderDeskView } from './OrderDeskView';
import { CatalogueView } from './CatalogueView';
import { ScreenshotView } from './ScreenshotView';
import { SupportB2BView } from './SupportB2BView';
import { OrderDraftPanel } from './OrderDraftPanel';
import { BackendModal } from './BackendModal';

import Link from 'next/link';
import { Maximize2, MessageCircle, Settings2, Store, X } from 'lucide-react';

const MOBILE_TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'chat', label: 'Order Desk' },
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'screenshot', label: 'Screenshot' },
  { id: 'support', label: 'Support' },
];

export interface WholesaleAppProps {
  embedded?: boolean;
  initialTab?: WorkspaceTab;
  initialPrompt?: string | null;
  onClose?: () => void;
}

export function WholesaleApp({
  embedded = false,
  initialTab = 'chat',
  initialPrompt = null,
  onClose,
}: WholesaleAppProps = {}) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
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

  const [threadId, setThreadId] = useState<string>(() => makeClientId('thread'));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [typingLabel, setTypingLabel] = useState('');

  // Order draft state
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [city, setCity] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [latestQuote, setLatestQuote] = useState<OrderQuote | null>(null);
  const [draftResult, setDraftResult] = useState<DraftResponse | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  // Screenshot tab state
  const [lastScreenshotResult, setLastScreenshotResult] = useState<ScreenshotParseResponse | null>(
    null
  );
  const [lastScreenshotName, setLastScreenshotName] = useState<string | null>(null);
  const [lastScreenshotError, setLastScreenshotError] = useState<string | null>(null);

  // Overlays
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [backendModalOpen, setBackendModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const client = useMemo(() => createWholesaleClient(apiBaseUrl), [apiBaseUrl]);

  const cartMap = useMemo(() => {
    const map = new Map<string, CartItem>();
    for (const item of cartItems) {
      map.set(item.product.id, item);
    }
    return map;
  }, [cartItems]);

  const totalCartUnits = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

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
      const catalogueError =
        catalogueRes.status === 'rejected'
          ? catalogueRes.reason instanceof Error
            ? catalogueRes.reason.message
            : 'Catalogue check failed'
          : catalogueAvailable
            ? null
            : 'Catalogue needs attention';

      const screenshotEnabled =
        infoRes.status === 'fulfilled' && Boolean(infoRes.value.screenshot_ocr_configured);
      const llmConfigured = Boolean(health.llm_configured);

      return {
        state: catalogueAvailable ? 'online' : 'degraded',
        baseUrl: probeClient.baseUrl,
        healthOk: true,
        llmConfigured,
        catalogueAvailable,
        catalogueCount,
        catalogueError,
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
        errorMessage: 'Server offline',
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

  // Resolve runtime FastAPI URL once on mount and probe backend asynchronously.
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

  const appendMessage = useCallback((message: Omit<ChatMessage, 'id' | 'createdAt'>) => {
    setMessages((prev) => [
      ...prev,
      {
        ...message,
        id: makeClientId('msg'),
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
    (product: Product, quantity = 1) => {
      const normalized = normalizeProduct(product);
      if (!normalized.id || normalized.available === false) return;

      setCartItems((prev) => {
        const idx = prev.findIndex((entry) => entry.product.id === normalized.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            product: normalized,
            quantity: clampQuantity(updated[idx].quantity + quantity),
          };
          return updated;
        }
        return [...prev, { product: normalized, quantity: clampQuantity(quantity) }];
      });
      invalidateQuote();
      showToast('Added to order draft. Confirm pack size and stock with store.');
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

  const handleClearCart = useCallback(() => {
    setCartItems([]);
    invalidateQuote();
    showToast('Order draft cleared.');
  }, [invalidateQuote, showToast]);

  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || busy) return;

      setActiveTab('chat');
      setBusy(true);
      setTypingLabel('Checking the request and store catalogue…');
      appendMessage({ role: 'user', kind: 'text', text });

      try {
        const task = await client.sendChat(text, threadId);
        const taskId = task.Task_ID || task.task_id;
        if (!taskId) {
          throw new WholesaleApiError(
            'The backend did not return a valid task identifier.',
            `${client.baseUrl}/chat`
          );
        }

        const result = await client.pollChatResult(taskId);
        const cleanText =
          extractReadableAnswer(result.Answer ?? result.answer) ||
          'Here is the available information from the catalogue.';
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
          productsHeading: products.length ? 'Matching products from the catalogue' : undefined,
          quote: quote || undefined,
        });
      } catch (err) {
        appendMessage({
          role: 'assistant',
          kind: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Something went wrong while contacting the backend.',
        });
      } finally {
        setBusy(false);
        setTypingLabel('');
      }
    },
    [appendMessage, busy, client, threadId]
  );

  const handleBrowseCatalogue = useCallback(() => {
    setActiveTab('catalogue');
  }, []);

  const handleUploadScreenshot = useCallback(
    async (file: File) => {
      const check = validateScreenshotFile(file);
      if (!check.valid) {
        const msg = check.error || 'Choose a supported screenshot image.';
        setLastScreenshotError(msg);
        showToast(msg);
        return;
      }

      if (busy) return;
      setBusy(true);
      setTypingLabel('Reading visible order rows and checking catalogue matches…');
      setLastScreenshotError(null);
      setLastScreenshotName(file.name);
      appendMessage({
        role: 'user',
        kind: 'text',
        text: `Order screenshot uploaded: ${file.name}`,
      });

      try {
        const result = await client.parseScreenshot(file);
        setLastScreenshotResult(result);
        appendMessage({
          role: 'assistant',
          kind: 'screenshot',
          text: 'Review the extracted items below and confirm each product and quantity before adding it to your draft.',
          screenshotResult: result,
          screenshotFileName: file.name,
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Screenshot reading failed.';
        setLastScreenshotError(msg);
        appendMessage({
          role: 'assistant',
          kind: 'error',
          text: msg,
        });
      } finally {
        setBusy(false);
        setTypingLabel('');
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
        items: cartItems.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
        })),
        city: city.trim(),
      });
      setLatestQuote(response.quote);
      appendMessage({
        role: 'assistant',
        kind: 'quote',
        text: 'Calculated an updated order quote from the backend catalogue.',
        quote: response.quote,
      });
      showToast('Quote calculated. Confirm delivery details with the store.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not calculate the order quote.';
      setDraftError(msg);
      showToast(msg);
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
        items: cartItems.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
        })),
        city: city.trim(),
        customer_name: customerName.trim() || null,
        phone: customerPhone.trim() || null,
      });
      setDraftResult(response);
      showToast(`Order draft ${response.draft_id} prepared.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not prepare the order draft.';
      setDraftError(msg);
      showToast(msg);
    } finally {
      setDraftBusy(false);
      setBusy(false);
    }
  }, [busy, cartItems, city, client, customerName, customerPhone, latestQuote, showToast]);

  const handleNewChat = useCallback(() => {
    setThreadId(makeClientId('thread'));
    setMessages([]);
    setLastScreenshotResult(null);
    setLastScreenshotError(null);
    showToast('New conversation started.');
  }, [showToast]);

  const handleApplyBaseUrl = useCallback(
    (nextUrl: string) => {
      setApiBaseUrl(nextUrl);
      setBackendModalOpen(false);
      showToast('Connecting…');
      void checkBackendStatus(nextUrl);
    },
    [checkBackendStatus, showToast]
  );

  const handleOpenCart = useCallback(() => {
    // Open slide-over drawer in embedded widget or viewports narrower than xl; on full desktop focus the rail.
    if (embedded || (typeof window !== 'undefined' && window.innerWidth < 1280)) {
      setCartDrawerOpen(true);
    } else {
      const cityInput = document.getElementById('rail-city');
      cityInput?.focus();
    }
  }, [embedded]);

  const initialPromptSentRef = useRef<string | null>(null);
  useEffect(() => {
    if (!initialPrompt || initialPromptSentRef.current === initialPrompt) return;
    const timer = window.setTimeout(() => {
      initialPromptSentRef.current = initialPrompt;
      void handleSendMessage(initialPrompt);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialPrompt, handleSendMessage]);

  const sharedDraftProps = {
    items: cartItems,
    city,
    customerName,
    customerPhone,
    onCityChange: (value: string) => {
      setCity(value);
      invalidateQuote();
    },
    onCustomerNameChange: setCustomerName,
    onCustomerPhoneChange: setCustomerPhone,
    onChangeQuantity: handleChangeQuantity,
    onRemoveItem: handleRemoveItem,
    onClearCart: handleClearCart,
    onCalculateQuote: handleCalculateQuote,
    onPrepareDraft: handlePrepareDraft,
    latestQuote,
    draftResult,
    busy,
    quoteBusy,
    draftBusy,
    draftError,
  };

  return (
    <div
      className={`flex flex-col overflow-hidden bg-canvas ${
        embedded ? 'h-full w-full' : 'h-dvh'
      }`}
    >
      {embedded ? (
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-forest-deep px-4 text-white">
          <div className="min-w-0">
            <p className="font-display truncate text-[17px] font-semibold leading-tight text-white">
              Wholesale Souq
            </p>
            <p className="truncate text-[11.5px] text-gold">
              AI Ordering Assistant
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleOpenCart}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-gold px-2.5 py-1.5 text-[12px] font-bold text-forest-deep transition-colors hover:bg-gold-hover"
            >
              <span>Draft</span>
              <span className="tabular-nums">({totalCartUnits})</span>
            </button>
            <Link
              href="/"
              title="Open full screen Order Desk"
              aria-label="Open full screen Order Desk"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </Link>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI Assistant"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>
      ) : (
        <TopNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          cartUnits={totalCartUnits}
          onOpenCart={handleOpenCart}
        />
      )}

      {/* Navigation row: always visible inside embedded widget, mobile-only on full page */}
      <nav
        aria-label="Workspace tabs"
        className={`flex h-11 shrink-0 items-center justify-between border-b border-line bg-surface px-2 ${
          embedded ? '' : 'md:hidden'
        }`}
      >
        {MOBILE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-full flex-1 items-center justify-center whitespace-nowrap text-[13px] font-semibold transition-colors ${
                isActive ? 'text-forest' : 'text-ink-secondary'
              }`}
            >
              {tab.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2.5 bottom-0 h-[2.5px] rounded-t-full bg-forest"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Main split workspace */}
      <main
        className={`mx-auto grid min-h-0 w-full flex-1 grid-cols-1 ${
          embedded ? '' : 'max-w-[1440px] xl:grid-cols-[minmax(0,1fr)_370px]'
        }`}
      >
        <div className="min-h-0 min-w-0">
          {activeTab === 'chat' && (
            <OrderDeskView
              messages={messages}
              busy={busy}
              typingLabel={typingLabel}
              backendStatus={backendStatus}
              cartMap={cartMap}
              onSendMessage={handleSendMessage}
              onBrowseCatalogue={handleBrowseCatalogue}
              onUploadScreenshot={handleUploadScreenshot}
              onOpenScreenshotTab={() => setActiveTab('screenshot')}
              onOpenSupportTab={() => setActiveTab('support')}
              onAddToCart={handleAddToCart}
              onChangeQuantity={handleChangeQuantity}
              onNewChat={handleNewChat}
              onRetryConnection={() => void checkBackendStatus()}
              embedded={embedded}
              extraToolbarLinks={
                embedded ? undefined : (
                  <div className="hidden items-center gap-1.5 sm:flex">
                    <Link
                      href="/store"
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-muted hover:text-forest"
                    >
                      <Store className="h-3.5 w-3.5" aria-hidden="true" />
                      Storefront
                    </Link>
                    <Link
                      href="/whatsapp"
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-muted hover:text-[#008069]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      WhatsApp
                    </Link>
                  </div>
                )
              }
            />
          )}

          {activeTab === 'catalogue' && (
            <CatalogueView
              backendStatus={backendStatus}
              cartMap={cartMap}
              onAddToCart={handleAddToCart}
              onChangeQuantity={handleChangeQuantity}
            />
          )}

          {activeTab === 'screenshot' && (
            <ScreenshotView
              backendStatus={backendStatus}
              busy={busy}
              lastResult={lastScreenshotResult}
              lastFileName={lastScreenshotName}
              lastError={lastScreenshotError}
              onUploadScreenshot={handleUploadScreenshot}
              onAddConfirmed={handleAddToCart}
            />
          )}

          {activeTab === 'support' && (
            <SupportB2BView
              busy={busy}
              onDispatchToChat={(prompt) => void handleSendMessage(prompt)}
            />
          )}
        </div>

        {/* Persistent desktop right rail (hidden inside embedded widget) */}
        {!embedded && (
          <div className="hidden min-h-0 xl:block">
            <OrderDraftPanel {...sharedDraftProps} />
          </div>
        )}
      </main>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-surface px-4 py-1.5 text-[12px] text-ink-muted sm:px-7">
        <span>Developed by Mr Faizan</span>
        <button
          type="button"
          onClick={() => setBackendModalOpen(true)}
          aria-label="Server settings"
          title="Server settings"
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-forest"
        >
          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </footer>

      {/* Slide-over Order Draft drawer */}
      <AnimatePresence>
        {cartDrawerOpen && (
          <div
            className={`${embedded ? 'absolute' : 'fixed'} inset-0 z-40 flex justify-end ${
              embedded ? '' : 'xl:hidden'
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="Order draft drawer"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setCartDrawerOpen(false)}
              className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full w-full max-w-[360px] shadow-2xl"
            >
              <OrderDraftPanel
                {...sharedDraftProps}
                isDrawer
                onCloseMobile={() => setCartDrawerOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FastAPI backend status & URL modal */}
      <BackendModal
        open={backendModalOpen}
        onClose={() => setBackendModalOpen(false)}
        status={backendStatus}
        onApplyBaseUrl={handleApplyBaseUrl}
        onRetry={() => void checkBackendStatus()}
      />

      {/* Non-blocking status toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className={`${
              embedded
                ? 'absolute left-1/2 top-[106px]'
                : 'fixed left-1/2 top-[116px] md:top-[76px]'
            } z-50 max-w-[calc(100%-24px)] -translate-x-1/2 rounded-xl bg-forest-deep px-5 py-2.5 text-center text-[13.5px] font-semibold text-white shadow-lg`}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
