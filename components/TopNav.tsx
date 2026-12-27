'use client';

import type { WorkspaceTab } from '@/lib/wholesale-types';
import { ShoppingBag } from 'lucide-react';

interface TopNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  cartUnits: number;
  onOpenCart: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'chat', label: 'Order Desk' },
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'screenshot', label: 'Screenshot' },
  { id: 'support', label: 'Support' },
];

export function TopNav({ activeTab, onSelectTab, cartUnits, onOpenCart }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-white/10 bg-forest-deep shadow-sm">
      <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-7">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('chat')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight text-white transition-opacity hover:opacity-90 focus-visible:outline-gold sm:text-[23px]"
        >
          Wholesale Souq
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Workspace navigation"
          className="hidden h-full items-center gap-7 md:flex lg:gap-9"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex h-full shrink-0 items-center whitespace-nowrap text-[14.5px] font-medium transition-colors focus-visible:outline-gold ${
                  isActive ? 'text-white' : 'text-white/75 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-gold"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single high-contrast gold primary action */}
        <button
          type="button"
          onClick={onOpenCart}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-gold px-4 py-2.5 text-[13.5px] font-bold text-forest-deep shadow-sm transition-colors hover:bg-gold-hover focus-visible:outline-white sm:px-5"
        >
          <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Order Draft</span>
          <span className="tabular-nums opacity-85">({cartUnits})</span>
        </button>
      </div>
    </header>
  );
}
