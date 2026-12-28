'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import type { WorkspaceTab } from '@/lib/wholesale-types';
import { WholesaleApp } from './WholesaleApp';
import {
  Apple,
  ArrowRight,
  BotMessageSquare,
  Box,
  Carrot,
  Handshake,
  LayoutGrid,
  MessageCircle,
  Package,
  Phone,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
  User,
  X,
} from 'lucide-react';

interface CategoryTile {
  id: string;
  label: string;
  labelAr: string;
  subtitle: string;
  tab: WorkspaceTab;
  prompt: string | null;
  Icon: typeof Apple;
  tone: string;
}

const CATEGORIES: CategoryTile[] = [
  {
    id: 'fruits',
    label: 'Fruits',
    labelAr: 'فواكه',
    subtitle: 'Check listed fruit items & OMR prices',
    tab: 'chat',
    prompt: 'Show me available wholesale fruits with prices in OMR.',
    Icon: Apple,
    tone: 'bg-[#FEF3D9] text-[#9A5D0A]',
  },
  {
    id: 'vegetables',
    label: 'Vegetables',
    labelAr: 'خضروات',
    subtitle: 'Fresh daily crates & market availability',
    tab: 'chat',
    prompt: 'Show me available wholesale vegetables with prices in OMR.',
    Icon: Carrot,
    tone: 'bg-[#E5F4EC] text-[#0E5A40]',
  },
  {
    id: 'full-cartons',
    label: 'Full Cartons',
    labelAr: 'كرتون كامل',
    subtitle: 'Bulk wholesale full-carton pricing',
    tab: 'chat',
    prompt: 'Show me full carton wholesale options from the catalogue.',
    Icon: Package,
    tone: 'bg-[#E6F1ED] text-[#0B4332]',
  },
  {
    id: 'half-boxes',
    label: 'Half & 1/5 Boxes',
    labelAr: 'نصف صندوق و ١/٥',
    subtitle: 'Smaller split-pack quantities clearly marked',
    tab: 'chat',
    prompt: 'Which products are available as half box or 1/5 box?',
    Icon: Box,
    tone: 'bg-[#E8F0F4] text-[#1F4A61]',
  },
  {
    id: 'offers',
    label: 'Offers & Deals',
    labelAr: 'العروض اليومية',
    subtitle: 'Ask about current listed market offers',
    tab: 'chat',
    prompt: 'What current offers or featured items are in the catalogue?',
    Icon: Tag,
    tone: 'bg-[#FDF0DE] text-[#9A5B0B]',
  },
  {
    id: 'all',
    label: 'All Prices',
    labelAr: 'كل الأسعار',
    subtitle: 'Open the full live catalogue',
    tab: 'catalogue',
    prompt: null,
    Icon: LayoutGrid,
    tone: 'bg-[#F3F6F4] text-[#072F23]',
  },
];

const HELPER_SEQUENCE = [
  'Need help?',
  'I am here to help',
  'with any complaint or order',
];

export function StorefrontPage() {
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [widgetTab, setWidgetTab] = useState<WorkspaceTab>('chat');
  const [widgetPrompt, setWidgetPrompt] = useState<string | null>(null);
  const [widgetSession, setWidgetSession] = useState(0);
  const [calloutDismissed, setCalloutDismissed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Close account menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [menuOpen]);

  const openWidget = (tab: WorkspaceTab = 'chat', prompt: string | null = null) => {
    setWidgetTab(tab);
    setWidgetPrompt(prompt);
    setWidgetSession((prev) => prev + 1);
    setWidgetOpen(true);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-dvh bg-white text-[#1A1A1A]">
      {/* Slim announcement strip matching storefront screenshot */}
      <div className="flex h-9 items-center justify-center border-b border-[#E8E8E8] bg-white px-4 text-[13px] font-medium tracking-[0.01em] text-[#262626]">
        Welcome to our store
      </div>

      {/* Main clean storefront header */}
      <header className="sticky top-0 z-30 border-b border-[#EBEBEB] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[64px] max-w-[1360px] items-center justify-between gap-2 px-4 sm:h-[68px] sm:px-8">
          <Link
            href="/store"
            className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[15.5px] font-medium tracking-[-0.01em] text-[#141414] sm:gap-2 sm:text-[22px]"
          >
            <span>Wholesale Souq</span>
            <span className="text-[#8A8A8A]">-</span>
            <span dir="rtl" className="font-arabic font-semibold">
              سوق الجملة
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => openWidget('catalogue', null)}
              aria-label="Search wholesale prices"
              title="Search prices"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#1F1F1F] transition-colors hover:bg-[#F3F4F3]"
            >
              <Search className="h-[20px] w-[20px]" strokeWidth={1.65} aria-hidden="true" />
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Switch workspace view"
                aria-expanded={menuOpen}
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#1F1F1F] transition-colors hover:bg-[#F3F4F3]"
              >
                <User className="h-[20px] w-[20px]" strokeWidth={1.65} aria-hidden="true" />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-12 w-56 overflow-hidden rounded-xl border border-[#E5E7E5] bg-white py-1.5 shadow-xl"
                  >
                    <Link
                      href="/"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between px-4 py-2.5 text-[14px] font-medium text-[#1C1C1C] transition-colors hover:bg-[#F3F6F4]"
                    >
                      <span>Full Order Desk</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#5B6B63]" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/whatsapp"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between px-4 py-2.5 text-[14px] font-medium text-[#1C1C1C] transition-colors hover:bg-[#F3F6F4]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <MessageCircle className="h-4 w-4 text-[#008069]" aria-hidden="true" />
                        WhatsApp View
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#5B6B63]" aria-hidden="true" />
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => openWidget('chat', null)}
              aria-label="Open order assistant"
              title="Open AI Ordering Assistant"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#1F1F1F] transition-colors hover:bg-[#F3F4F3]"
            >
              <ShoppingBag className="h-[20px] w-[20px]" strokeWidth={1.65} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-width real Wholesale Market hero banner */}
      <section className="relative h-[360px] w-full overflow-hidden bg-[#1D2421] sm:h-[430px] lg:h-[470px]">
        <img
          src="/assets/store-hero-market.png"
          alt="Wholesale Souq fresh fruit and vegetable market floor"
          className="h-full w-full scale-[1.03] object-cover object-center"
        />
        {/* Subtle overall darkening for crisp legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/25 to-black/38"
        />

        {/* Frosted emerald-tinted overlay card anchored precisely over the center-lower area */}
        <div className="absolute inset-x-0 top-[67%] flex -translate-y-1/2 justify-center px-4">
          <div className="flex min-w-[260px] flex-col items-center rounded-xl border border-white/25 bg-[#071C15]/88 px-10 py-7 text-center shadow-[0_18px_48px_rgba(0,0,0,0.45)] backdrop-blur-md sm:min-w-[330px] sm:px-14 sm:py-9">
            <a
              href="tel:90936355"
              className="inline-flex items-center gap-2 text-[17px] font-medium tracking-[0.02em] text-white transition-opacity hover:opacity-90 sm:text-[19px]"
            >
              <Phone className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>Phone: 90936355</span>
            </a>

            <button
              type="button"
              onClick={() => openWidget('catalogue', null)}
              className="mt-4 inline-flex h-[46px] min-w-[164px] items-center justify-center border border-white/90 bg-white/10 px-7 text-[15px] font-medium tracking-[0.02em] text-white transition-all hover:bg-white hover:text-[#0B3629]"
            >
              See Prices
            </button>
          </div>
        </div>
      </section>

      {/* Bilingual Promise Section matching screenshot */}
      <section className="mx-auto max-w-[1040px] px-5 pb-12 pt-10 text-center sm:px-8 sm:pt-12">
        <h1
          dir="rtl"
          className="font-arabic text-balance text-[26px] font-semibold leading-snug text-[#151515] sm:text-[38px]"
        >
          <Handshake
            className="ml-2 inline-block h-7 w-7 align-[-0.14em] text-[#B88214] sm:h-9 sm:w-9"
            aria-hidden="true"
          />
          وعدنا لك: تدفع سعر السوق الحقيقي، لا أكثر
          <ShoppingCart
            className="mr-2 inline-block h-6 w-6 align-[-0.12em] text-[#0B4332] sm:h-8 sm:w-8"
            aria-hidden="true"
          />
        </h1>

        <p className="text-balance mt-5 text-[23px] font-normal leading-snug tracking-[-0.01em] text-[#1A1A1A] sm:text-[35px]">
          <Handshake
            className="mr-2 inline-block h-6 w-6 align-[-0.12em] text-[#B88214] sm:h-8 sm:w-8"
            aria-hidden="true"
          />
          Our Promise to You: Pay the Real Market Price, Nothing More!
          <ShoppingCart
            className="ml-2 inline-block h-6 w-6 align-[-0.12em] text-[#0B4332] sm:h-8 sm:w-8"
            aria-hidden="true"
          />
        </p>
      </section>

      {/* Shop by Category — opens the corner AI assistant pre-targeted to FastAPI */}
      <section className="mx-auto max-w-[1280px] px-5 pb-28 sm:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[28px] font-medium tracking-[-0.015em] text-[#161616] sm:text-[32px]">
              Shop by Category
            </h2>
            <p className="mt-1 text-[14.5px] text-[#5C6661]">
              Live prices and stock load directly from Wholesale Souq.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openWidget('catalogue', null)}
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B4332] transition-colors hover:text-[#072F23]"
          >
            <span>Open full catalogue</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((category) => {
            const Icon = category.Icon;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => openWidget(category.tab, category.prompt)}
                className="group flex items-start gap-4 rounded-2xl border border-[#E4E8E5] bg-[#FAFBFB] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B4332]/40 hover:bg-white hover:shadow-md"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${category.tone}`}
                >
                  <Icon className="h-6 w-6" strokeWidth={1.85} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[17px] font-semibold text-[#151E19] group-hover:text-[#0B4332]">
                      {category.label}
                    </h3>
                    <span dir="rtl" className="font-arabic text-[14px] text-[#5F6C65]">
                      {category.labelAr}
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#5F6B65]">
                    {category.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-[#E8ECEA] bg-white px-5 py-5 text-center text-[13px] text-[#5C6661]">
        Developed by Mr Faizan
      </footer>

      {/* Corner AI Assistant Launcher (replaces floating WhatsApp logo) */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
        <AnimatePresence>
          {!widgetOpen && !calloutDismissed && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.94 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => openWidget('chat', null)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openWidget('chat', null);
                }
              }}
              className="relative max-w-[264px] cursor-pointer rounded-2xl border border-[#DFB95E]/55 bg-[#072F23] px-4 py-3.5 pr-8 text-left text-white shadow-[0_14px_34px_rgba(7,47,35,0.34)] transition-transform hover:-translate-y-0.5"
            >
              <button
                type="button"
                aria-label="Dismiss helper message"
                onClick={(e) => {
                  e.stopPropagation();
                  setCalloutDismissed(true);
                }}
                className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#DFB95E]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>AI Ordering & Support</span>
              </div>

              <div className="space-y-0.5 text-[13.5px] leading-snug">
                {HELPER_SEQUENCE.map((line, index) => (
                  <motion.p
                    key={line}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.08 + index * 0.16,
                      duration: 0.28,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={
                      index === 0
                        ? 'font-bold text-[#DFB95E]'
                        : 'font-medium text-white/95'
                    }
                  >
                    {line}
                  </motion.p>
                ))}
              </div>

              {/* Speech bubble tail pointing to the AI button */}
              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] right-6 h-3.5 w-3.5 rotate-45 border-b border-r border-[#DFB95E]/55 bg-[#072F23]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating AI Assistant Logo Button */}
        {!widgetOpen && (
          <motion.button
            type="button"
            initial={false}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => openWidget('chat', null)}
            aria-label="Open Wholesale Souq AI Assistant"
            className="relative flex h-[64px] w-[64px] items-center justify-center rounded-full border-2 border-[#DFB95E] bg-gradient-to-br from-[#0E543E] to-[#072F23] text-[#DFB95E] shadow-[0_10px_30px_rgba(7,47,35,0.42)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#DFB95E]/50"
          >
            <motion.span
              aria-hidden="true"
              animate={{ scale: [1, 1.24, 1], opacity: [0.55, 0, 0.55] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#DFB95E]"
            />
            <BotMessageSquare className="h-7 w-7" strokeWidth={1.9} aria-hidden="true" />
            <Sparkles
              className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#F6DD93]"
              aria-hidden="true"
            />
          </motion.button>
        )}
      </div>

      {/* Corner embedded AI Assistant drawer (just under half-screen width on desktop) */}
      <AnimatePresence>
        {widgetOpen && (
          <motion.aside
            key="ai-corner-drawer"
            role="dialog"
            aria-modal="false"
            aria-label="Wholesale Souq AI Ordering Assistant"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-3 right-3 z-50 flex h-[min(780px,calc(100dvh-24px))] w-[min(480px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-[#0B4332]/25 bg-canvas shadow-[0_24px_64px_rgba(7,35,26,0.34)] sm:bottom-5 sm:right-5 sm:w-[min(520px,44vw)]"
          >
            <WholesaleApp
              key={`${widgetTab}-${widgetSession}`}
              embedded
              initialTab={widgetTab}
              initialPrompt={widgetPrompt}
              onClose={() => setWidgetOpen(false)}
            />
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
