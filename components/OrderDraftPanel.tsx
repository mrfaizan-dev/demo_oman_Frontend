'use client';

import { useEffect, useRef } from 'react';
import type { CartItem, DraftResponse, OrderQuote } from '@/lib/wholesale-types';
import {
  classifyPackTier,
  formatOMR,
  getPackTierLabel,
  summarizeCartPackTiers,
} from '@/lib/wholesale-utils';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';

interface OrderDraftPanelProps {
  items: CartItem[];
  city: string;
  customerName: string;
  customerPhone: string;
  onCityChange: (value: string) => void;
  onCustomerNameChange: (value: string) => void;
  onCustomerPhoneChange: (value: string) => void;
  onChangeQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onCalculateQuote: () => void;
  onPrepareDraft: () => void;
  latestQuote: OrderQuote | null;
  draftResult: DraftResponse | null;
  busy: boolean;
  quoteBusy: boolean;
  draftBusy: boolean;
  draftError: string | null;
  onCloseMobile?: () => void;
  isDrawer?: boolean;
}

export function OrderDraftPanel({
  items,
  city,
  customerName,
  customerPhone,
  onCityChange,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onChangeQuantity,
  onRemoveItem,
  onClearCart,
  onCalculateQuote,
  onPrepareDraft,
  latestQuote,
  draftResult,
  busy,
  quoteBusy,
  draftBusy,
  draftError,
  onCloseMobile,
  isDrawer = false,
}: OrderDraftPanelProps) {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (draftResult || latestQuote) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [draftResult, latestQuote]);

  const packSummary = summarizeCartPackTiers(items);
  const packSummaryParts = [
    packSummary.full > 0 ? `${packSummary.full} full` : null,
    packSummary.half > 0 ? `${packSummary.half} half` : null,
    packSummary.fifth > 0 ? `${packSummary.fifth} (1/5 box)` : null,
    packSummary.standard > 0 ? `${packSummary.standard} pack` : null,
  ].filter(Boolean);

  return (
    <aside
      aria-label="Order draft"
      className={`flex h-full min-h-0 flex-col bg-surface ${
        isDrawer ? '' : 'border-l border-line'
      }`}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-line bg-forest-soft/60 px-5 py-4">
        <div>
          <h2 className="text-[16px] font-bold text-ink">Order draft</h2>
          <p className="tabular-nums text-[13px] text-ink-secondary">
            {packSummary.totalUnits === 0
              ? 'No items added'
              : `${packSummary.totalUnits} ${packSummary.totalUnits === 1 ? 'unit' : 'units'}${
                  packSummaryParts.length ? ` · ${packSummaryParts.join(' · ')}` : ''
                }`}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {items.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={onClearCart}
              className="rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface hover:text-danger disabled:opacity-40"
            >
              Clear
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close order draft"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface hover:text-ink"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable item list & form */}
      <div className="souq-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-canvas px-5 py-9 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-soft text-forest">
              <ShoppingBag className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <p className="mt-3 text-[14.5px] font-semibold text-ink">Your draft is empty</p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">
              Add produce from chat recommendations, catalogue, or screenshot review.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {items.map(({ product, quantity }) => {
              const tier = classifyPackTier(product);
              const tierLabel = getPackTierLabel(tier);
              const normalizedPack = (product.pack_size || '').toLowerCase();
              const packAlreadyDescribesTier =
                (tier === 'half' &&
                  (normalizedPack.includes('half') || normalizedPack.includes('نصف') || normalizedPack.includes('1/2'))) ||
                (tier === 'fifth' &&
                  (normalizedPack.includes('1/5') || normalizedPack.includes('fifth') || normalizedPack.includes('خمس'))) ||
                (tier === 'full' &&
                  (normalizedPack.includes('full') ||
                    normalizedPack.includes('carton') ||
                    normalizedPack.includes('كرتون') ||
                    normalizedPack.includes('box')));

              return (
                <div key={product.id} className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p
                        dir="auto"
                        className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink"
                      >
                        {product.name}
                      </p>
                      <p className="mt-1 text-[13px] text-ink-secondary">
                        <span className="tabular-nums font-semibold text-brass">
                          {formatOMR(product.price_omr)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        {product.pack_size || tierLabel}
                      </p>
                      {tier !== 'standard' && !packAlreadyDescribesTier && (
                        <p className="mt-0.5 text-[12.5px] font-semibold text-forest">
                          {tierLabel}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRemoveItem(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-line-strong bg-canvas">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onChangeQuantity(product.id, -1)}
                        aria-label={`Decrease quantity for ${product.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-l-lg text-ink-secondary transition-colors hover:bg-surface hover:text-ink disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="tabular-nums min-w-[30px] text-center text-[13.5px] font-bold text-ink">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onChangeQuantity(product.id, 1)}
                        aria-label={`Increase quantity for ${product.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-r-lg text-ink-secondary transition-colors hover:bg-surface hover:text-ink disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {product.price_omr !== null &&
                      product.price_omr !== undefined &&
                      Number.isFinite(Number(product.price_omr)) && (
                        <span className="tabular-nums text-[14px] font-bold text-ink">
                          {formatOMR(Number(product.price_omr) * quantity)}
                        </span>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Delivery & customer details */}
        <div className="space-y-3.5 border-t border-line pt-4">
          <div>
            <label
              htmlFor={isDrawer ? 'drawer-city' : 'rail-city'}
              className="mb-1.5 block text-[13px] font-semibold text-ink"
            >
              Delivery area
            </label>
            <input
              id={isDrawer ? 'drawer-city' : 'rail-city'}
              type="text"
              value={city}
              onChange={(e) => onCityChange(e.target.value)}
              placeholder="e.g. Muscat, Barka, Seeb"
              className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={isDrawer ? 'drawer-name' : 'rail-name'}
                className="mb-1.5 block text-[13px] font-semibold text-ink"
              >
                Name
              </label>
              <input
                id={isDrawer ? 'drawer-name' : 'rail-name'}
                type="text"
                value={customerName}
                onChange={(e) => onCustomerNameChange(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor={isDrawer ? 'drawer-phone' : 'rail-phone'}
                className="mb-1.5 block text-[13px] font-semibold text-ink"
              >
                Phone
              </label>
              <input
                id={isDrawer ? 'drawer-phone' : 'rail-phone'}
                type="tel"
                value={customerPhone}
                onChange={(e) => onCustomerPhoneChange(e.target.value)}
                placeholder="+968..."
                className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Live quote summary */}
        {latestQuote && (
          <div className="rounded-2xl border border-gold/50 bg-brass-soft p-4 text-[13.5px]">
            <div className="flex items-center justify-between text-ink-secondary">
              <span>Quoted subtotal</span>
              <span className="tabular-nums font-semibold text-ink">
                {formatOMR(latestQuote.subtotal_omr)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-ink-secondary">
              <span>Delivery</span>
              <span className="tabular-nums font-semibold text-ink">
                {latestQuote.delivery_fee_omr == null
                  ? 'Confirm with store'
                  : formatOMR(latestQuote.delivery_fee_omr)}
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between border-t border-brass/25 pt-2.5">
              <span className="font-bold text-ink">
                {latestQuote.grand_total_omr == null ? 'Subtotal only' : 'Estimated total'}
              </span>
              <span className="tabular-nums text-[17px] font-bold text-brass">
                {latestQuote.grand_total_omr == null
                  ? formatOMR(latestQuote.subtotal_omr)
                  : formatOMR(latestQuote.grand_total_omr)}
              </span>
            </div>
            {latestQuote.delivery_note && (
              <p className="mt-2 text-[12.5px] leading-snug text-ink-secondary">
                {latestQuote.delivery_note}
              </p>
            )}
          </div>
        )}

        {/* Draft created confirmation */}
        {draftResult && (
          <div className="rounded-2xl border border-forest/30 bg-forest-soft p-4 text-[13.5px]">
            <div className="flex items-center gap-2 font-bold text-forest">
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">Draft {draftResult.draft_id} ready</span>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-secondary">
              Saved in temporary session memory only. Not submitted to Wholesale Souq, Shopify, or WhatsApp.
            </p>
          </div>
        )}

        {draftError && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-danger">
            {draftError}
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Footer CTAs */}
      <div className="shrink-0 space-y-2.5 border-t border-line bg-surface px-5 py-4">
        <button
          type="button"
          disabled={items.length === 0 || busy}
          onClick={onCalculateQuote}
          className="w-full rounded-xl bg-forest px-4 py-3 text-[14px] font-semibold text-white shadow-xs transition-colors hover:bg-forest-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted"
        >
          {quoteBusy ? 'Calculating quote…' : 'Calculate order quote'}
        </button>

        <button
          type="button"
          disabled={items.length === 0 || !latestQuote || busy}
          onClick={onPrepareDraft}
          className="w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-[14px] font-semibold text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45"
        >
          {draftBusy ? 'Preparing draft…' : 'Prepare demo order draft'}
        </button>

        <p className="pt-0.5 text-[12px] leading-relaxed text-ink-muted">
          Muscat/Barka uses the backend 2.900 OMR demo rule; other areas need store confirmation.
        </p>
      </div>
    </aside>
  );
}
