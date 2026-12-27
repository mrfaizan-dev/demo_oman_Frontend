'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type {
  BackendStatus,
  CartItem,
  ChatMessage,
  Product,
  QuickAction,
} from '@/lib/wholesale-types';
import { QUICK_ACTIONS } from '@/lib/wholesale-data';
import { isArabicText } from '@/lib/wholesale-utils';
import { ProductCard } from './ProductCard';
import { QuoteCard } from './QuoteCard';
import { ScreenshotReviewCard } from './ScreenshotReviewCard';
import { FormattedAnswer } from './FormattedAnswer';
import {
  AlertCircle,
  Apple,
  ArrowRight,
  ArrowUp,
  Box,
  Building2,
  Carrot,
  Headphones,
  ImagePlus,
  LayoutGrid,
  Leaf,
  Package,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShoppingBasket,
  Tag,
  Truck,
} from 'lucide-react';

interface OrderDeskViewProps {
  messages: ChatMessage[];
  busy: boolean;
  typingLabel: string;
  backendStatus: BackendStatus;
  cartMap: Map<string, CartItem>;
  onSendMessage: (text: string) => void;
  onBrowseCatalogue: () => void;
  onUploadScreenshot: (file: File) => void;
  onOpenScreenshotTab: () => void;
  onOpenSupportTab: () => void;
  onAddToCart: (product: Product, qty: number) => void;
  onChangeQuantity: (productId: string, delta: number) => void;
  onNewChat: () => void;
  onOpenBackendModal: () => void;
  onRetryConnection: () => void;
  embedded?: boolean;
  extraToolbarLinks?: React.ReactNode;
}

function getQuickActionVisual(id: string) {
  switch (id) {
    case 'fruits':
      return { Icon: Apple, tone: 'bg-[#FEF3D9] text-[#9A5D0A]' };
    case 'vegetables':
      return { Icon: Carrot, tone: 'bg-[#E5F4EC] text-[#0E5A40]' };
    case 'apples':
      return { Icon: Apple, tone: 'bg-[#FDECEC] text-[#A02828]' };
    case 'bananas':
      return { Icon: ShoppingBasket, tone: 'bg-[#FEF5DC] text-[#966509]' };
    case 'tomatoes-onions':
      return { Icon: Leaf, tone: 'bg-[#EAF4EA] text-[#1D5D2E]' };
    case 'offers':
      return { Icon: Tag, tone: 'bg-[#FDF0DE] text-[#9A5B0B]' };
    case 'half-box':
      return { Icon: Box, tone: 'bg-[#E6F1ED] text-[#0B4332]' };
    case 'full-carton':
      return { Icon: Package, tone: 'bg-[#E6F1ED] text-[#0B4332]' };
    case 'start-order':
      return { Icon: ReceiptText, tone: 'bg-[#E6F2EC] text-[#0B4332]' };
    case 'delivery':
      return { Icon: Truck, tone: 'bg-[#FDF5E1] text-[#8F620A]' };
    case 'b2b':
      return { Icon: Building2, tone: 'bg-[#E8F0F4] text-[#1F4A61]' };
    case 'support':
      return { Icon: Headphones, tone: 'bg-[#F4EBE8] text-[#7D3A2A]' };
    default:
      return { Icon: LayoutGrid, tone: 'bg-forest-soft text-forest' };
  }
}

export function OrderDeskView({
  messages,
  busy,
  typingLabel,
  backendStatus,
  cartMap,
  onSendMessage,
  onBrowseCatalogue,
  onUploadScreenshot,
  onOpenScreenshotTab,
  onOpenSupportTab,
  onAddToCart,
  onChangeQuantity,
  onNewChat,
  onOpenBackendModal,
  onRetryConnection,
  embedded = false,
  extraToolbarLinks,
}: OrderDeskViewProps) {
  const [inputValue, setInputValue] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (messages.length === 0 && !busy) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, busy]);

  const handleSubmit = () => {
    const trimmed = inputValue.trim();
    if (!trimmed || busy) return;
    onSendMessage(trimmed);
    setInputValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleQuickAction = (action: QuickAction) => {
    if (action.action === 'browse') {
      onBrowseCatalogue();
    } else if (action.action === 'screenshot') {
      onOpenScreenshotTab();
    } else if (action.action === 'support') {
      onOpenSupportTab();
    } else if (action.prompt) {
      onSendMessage(action.prompt);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onUploadScreenshot(file);
    event.target.value = '';
  };

  const statusTone =
    backendStatus.state === 'online'
      ? 'bg-emerald-600'
      : backendStatus.state === 'degraded'
        ? 'bg-amber-600'
        : backendStatus.state === 'checking'
          ? 'bg-ink-muted'
          : 'bg-danger';

  const statusText =
    backendStatus.state === 'online'
      ? `Connected · ${backendStatus.catalogueCount ?? 0} catalogue items`
      : backendStatus.state === 'degraded'
        ? 'Backend online · check configuration'
        : backendStatus.state === 'checking'
          ? 'Connecting to FastAPI…'
          : `Backend offline (${backendStatus.baseUrl})`;

  const exploreActions = QUICK_ACTIONS.filter((q) => q.group === 'explore');
  const orderActions = QUICK_ACTIONS.filter((q) => q.group === 'order');

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      {/* Crisp workspace connection strip */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5 sm:px-7">
        <button
          type="button"
          onClick={onOpenBackendModal}
          className="flex min-w-0 items-center gap-2.5 text-left text-[13.5px] text-ink-secondary transition-colors hover:text-forest"
          title="Inspect backend endpoints or change URL"
        >
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${statusTone}`}
          />
          <span className="truncate font-semibold">{statusText}</span>
          <Settings2 className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {extraToolbarLinks}
          {backendStatus.state === 'offline' && (
            <button
              type="button"
              onClick={onRetryConnection}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New chat
          </button>
        </div>
      </div>

      {/* Scrollable chat canvas */}
      <div
        ref={scrollContainerRef}
        className="souq-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-7 sm:py-5"
        aria-live="polite"
      >
        <div className="mx-auto flex max-w-4xl flex-col gap-5">
          {messages.length === 0 ? (
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              {/* VIP Imperial Emerald Welcome Showcase */}
              <div className={`vip-hero-surface vip-card relative overflow-hidden rounded-2xl border border-forest-deep text-white ${embedded ? 'p-4' : 'p-5 sm:p-6'}`}>
                <div className={`grid grid-cols-1 items-center gap-5 ${embedded ? '' : 'lg:grid-cols-[minmax(0,1fr)_220px]'}`}>
                  <div>
                    <p className="text-[13.5px] font-semibold tracking-wide text-gold">
                      Wholesale Souq · سوق الجملة
                    </p>
                    <h1 className={`font-display text-balance mt-1.5 font-semibold leading-tight tracking-tight text-white ${embedded ? 'text-xl' : 'text-3xl sm:text-[36px]'}`}>
                      Fresh wholesale ordering, in Arabic or English.
                    </h1>
                    <p className={`mt-2 max-w-xl leading-relaxed text-white/85 ${embedded ? 'text-[13.5px]' : 'text-[15px]'}`}>
                      Ask for fruit, vegetables, full cartons, half boxes, or live OMR catalogue quotes — or upload an order screenshot to review items before drafting.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={onBrowseCatalogue}
                        className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-gold px-4 py-2 text-[13.5px] font-bold text-forest-deep shadow-sm transition-colors hover:bg-gold-hover disabled:opacity-50"
                      >
                        Browse Catalogue
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={onOpenScreenshotTab}
                        className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-50"
                      >
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        Read Screenshot
                      </button>
                    </div>
                  </div>

                  {/* Clean right-hand value summary (hidden when embedded in narrow corner drawer) */}
                  {!embedded && (
                    <div className="hidden divide-y divide-white/15 border-l border-white/15 pl-6 lg:block">
                      <div className="pb-3.5">
                        <p className="text-[15px] font-semibold text-gold">142-Item File</p>
                        <p className="mt-0.5 text-[13px] text-white/75">Backed by your real FastAPI catalogue</p>
                      </div>
                      <div className="py-3.5">
                        <p className="text-[15px] font-semibold text-gold">OMR Pricing</p>
                        <p className="mt-0.5 text-[13px] text-white/75">Full carton, half box & 1/5 packs</p>
                      </div>
                      <div className="pt-3.5">
                        <p className="text-[15px] font-semibold text-gold">Bilingual Desk</p>
                        <p className="mt-0.5 text-[13px] text-white/75">Natural Arabic & English ordering</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Honest offline alert when local FastAPI isn't running */}
              {backendStatus.state === 'offline' && (
                <div className="vip-card flex flex-col items-start justify-between gap-3 rounded-xl border border-warning/35 bg-warning-soft px-4 py-3.5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
                    <div>
                      <p className="text-[13.5px] font-bold text-ink">
                        FastAPI backend is offline at {backendStatus.baseUrl}
                      </p>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-secondary">
                        No fake products, prices, or stock are shown. Start FastAPI on port 8800 or update the URL.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenBackendModal}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-warning/40 bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-surface-muted"
                  >
                    Configure URL
                  </button>
                </div>
              )}

              {/* Charming elevated Quick-Action Cards */}
              <div className="space-y-4">
                <div>
                  <h2 className="mb-2.5 text-[14.5px] font-bold text-ink">
                    Explore produce & pack sizes
                  </h2>
                  <div className={`grid grid-cols-2 gap-2.5 ${embedded ? '' : 'sm:grid-cols-4'}`}>
                    {exploreActions.map((action) => {
                      const { Icon, tone } = getQuickActionVisual(action.id);
                      return (
                        <button
                          key={action.id}
                          type="button"
                          disabled={busy}
                          onClick={() => handleQuickAction(action)}
                          className="vip-card vip-card-hover group flex flex-col items-start rounded-xl border border-line bg-surface p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/35 disabled:opacity-50"
                        >
                          <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>
                            <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                          </div>
                          <span className="mt-2.5 text-[14px] font-semibold leading-snug text-ink group-hover:text-forest">
                            {action.label}
                          </span>
                          {action.labelAr && (
                            <span dir="rtl" className="mt-0.5 text-[13px] text-ink-muted">
                              {action.labelAr}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h2 className="mb-2.5 text-[14.5px] font-bold text-ink">
                    Orders, delivery & wholesale support
                  </h2>
                  <div className={`grid grid-cols-2 gap-2.5 ${embedded ? '' : 'sm:grid-cols-4'}`}>
                    {orderActions.map((action) => {
                      const { Icon, tone } = getQuickActionVisual(action.id);
                      return (
                        <button
                          key={action.id}
                          type="button"
                          disabled={busy}
                          onClick={() => handleQuickAction(action)}
                          className="vip-card vip-card-hover group flex flex-col items-start rounded-xl border border-line bg-surface p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/35 disabled:opacity-50"
                        >
                          <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>
                            <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                          </div>
                          <span className="mt-2.5 text-[14px] font-semibold leading-snug text-ink group-hover:text-forest">
                            {action.label}
                          </span>
                          {action.labelAr && (
                            <span dir="rtl" className="mt-0.5 text-[13px] text-ink-muted">
                              {action.labelAr}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.section>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const rtl = isArabicText(msg.text);

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex flex-col gap-3.5 ${isUser ? 'items-end' : 'items-start'}`}
                >
                  {msg.text && (
                    <div
                      dir={rtl ? 'rtl' : 'ltr'}
                      className={`max-w-[90%] break-words text-[15px] leading-relaxed sm:max-w-[80%] ${
                        isUser
                          ? 'whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-forest px-5 py-3 text-white shadow-sm'
                          : msg.kind === 'error'
                            ? 'whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-danger/30 bg-danger-soft px-5 py-3 font-medium text-danger'
                            : 'vip-card rounded-2xl rounded-tl-sm border border-line bg-surface px-5 py-3.5 text-ink'
                      }`}
                    >
                      {isUser || msg.kind === 'error' ? (
                        msg.text
                      ) : (
                        <FormattedAnswer text={msg.text} rtl={rtl} variant="light" />
                      )}
                    </div>
                  )}

                  {msg.products && msg.products.length > 0 && (
                    <div className="w-full space-y-3">
                      {msg.productsHeading && (
                        <p className="text-[14px] font-bold text-ink">
                          {msg.productsHeading}
                          <span className="tabular-nums font-medium text-ink-muted">
                            {' '}· {msg.products.length}
                          </span>
                        </p>
                      )}
                      <div className={`grid grid-cols-1 gap-4 ${embedded ? '' : 'min-[460px]:grid-cols-2 lg:grid-cols-3'}`}>
                        {msg.products.map((product) => (
                          <ProductCard
                            key={product.id || product.name}
                            product={product}
                            cartQuantity={cartMap.get(product.id)?.quantity ?? 0}
                            onAdd={onAddToCart}
                            onChangeQuantity={onChangeQuantity}
                            compact
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.quote && (
                    <div className="w-full max-w-2xl">
                      <QuoteCard quote={msg.quote} />
                    </div>
                  )}

                  {msg.screenshotResult && (
                    <div className="w-full max-w-3xl">
                      <ScreenshotReviewCard
                        result={msg.screenshotResult}
                        onAddConfirmed={onAddToCart}
                      />
                    </div>
                  )}
                </motion.div>
              );
            })
          )}

          {busy && (
            <div className="flex items-center gap-3 py-1 text-[14px] font-medium text-ink-secondary">
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-forest"
              />
              <span>{typingLabel || 'Checking the catalogue…'}</span>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </div>

      {/* Clear, generous composer */}
      <div className="shrink-0 border-t border-line bg-surface px-4 py-3.5 sm:px-7">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-canvas/70 p-2 transition-colors focus-within:border-forest focus-within:bg-surface focus-within:shadow-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (backendStatus.screenshotEnabled) {
                  fileInputRef.current?.click();
                } else {
                  onOpenScreenshotTab();
                }
              }}
              aria-label="Upload order screenshot"
              title={
                backendStatus.screenshotEnabled
                  ? 'Upload order screenshot (JPG, PNG, WebP, HEIC)'
                  : 'Open Screenshot tab for OCR status'
              }
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[13.5px] font-semibold text-ink-secondary transition-colors hover:bg-surface-muted hover:text-forest disabled:opacity-40"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Screenshot</span>
            </button>

            <label htmlFor="chat-composer" className="sr-only">
              Write your message in English or Arabic
            </label>
            <textarea
              id="chat-composer"
              ref={textareaRef}
              rows={1}
              value={inputValue}
              dir={isArabicText(inputValue) ? 'rtl' : 'auto'}
              onChange={(e) => {
                setInputValue(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Ask or order… / اكتب طلبك"
              className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] leading-6 text-ink placeholder:truncate placeholder:text-ink-muted focus:outline-none"
            />

            <button
              type="button"
              disabled={busy || !inputValue.trim()}
              onClick={handleSubmit}
              aria-label="Send message"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-forest px-4 text-[14px] font-semibold text-white transition-colors hover:bg-forest-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted"
            >
              <span>Send</span>
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-4 px-1 text-[12.5px] text-ink-muted">
            <span>Listed catalogue prices · OMR</span>
            <span className="truncate">Drafts only · confirm availability with store</span>
          </div>
        </div>
      </div>
    </div>
  );
}
