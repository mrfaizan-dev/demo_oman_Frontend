'use client';

import { useState } from 'react';
import type { Product, ScreenshotParseResponse } from '@/lib/wholesale-types';
import {
  clampQuantity,
  classifyPackTier,
  formatOMR,
  getPackTierLabel,
} from '@/lib/wholesale-utils';
import { Check, Minus, Plus, ScanSearch } from 'lucide-react';

interface ScreenshotReviewCardProps {
  result: ScreenshotParseResponse;
  onAddConfirmed: (product: Product, quantity: number) => void;
}

export function ScreenshotReviewCard({ result, onAddConfirmed }: ScreenshotReviewCardProps) {
  const items = Array.isArray(result.items) ? result.items : [];
  const [quantities, setQuantities] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {};
    items.forEach((item, index) => {
      if (typeof item.quantity === 'number' && Number.isFinite(item.quantity) && item.quantity > 0) {
        initial[index] = clampQuantity(item.quantity);
      }
    });
    return initial;
  });
  const [addedKeys, setAddedKeys] = useState<Record<string, boolean>>({});

  const updateRowQty = (index: number, delta: number) => {
    setQuantities((prev) => {
      const current = prev[index] ?? 0;
      const next = Math.max(1, Math.min(1000, current + delta));
      return { ...prev, [index]: next };
    });
  };

  const handleConfirmAdd = (rowIndex: number, product: Product) => {
    const qty = quantities[rowIndex];
    if (!qty || qty < 1 || product.available === false || !product.id) return;
    onAddConfirmed(product, qty);
    setAddedKeys((prev) => ({ ...prev, [`${rowIndex}-${product.id}`]: true }));
  };

  return (
    <section className="vip-card w-full overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-brass-soft/70 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <ScanSearch className="h-4.5 w-4.5 text-brass" aria-hidden="true" />
          <h4 className="text-[15px] font-bold text-ink">
            Screenshot review
            <span className="ml-2 text-[13.5px] font-medium text-ink-secondary">· مراجعة الطلب</span>
          </h4>
        </div>
        <span className="tabular-nums text-[12.5px] font-semibold text-brass">
          {items.length} {items.length === 1 ? 'row detected' : 'rows detected'}
        </span>
      </div>

      <div className="p-5">
        <p className="text-[13.5px] text-ink-secondary">
          Suggested readings only. Confirm product, pack type, and quantity before adding to your draft.
        </p>

        {!items.length ? (
          <p className="mt-4 rounded-xl bg-canvas px-4 py-3.5 text-[14px] text-ink-secondary">
            {result.overall_note || 'No clear product rows were detected in this image.'}
          </p>
        ) : (
          <div className="mt-4 divide-y divide-line">
            {items.map((item, rowIndex) => {
              const matches = Array.isArray(item.catalogue_matches) ? item.catalogue_matches : [];
              const confidencePct = Math.round((Number(item.extraction_confidence) || 0) * 100);
              const confirmedQty = quantities[rowIndex];
              const rowTitle = item.screenshot_product_text || 'Unclear product';

              return (
                <div key={`${rowTitle}-${rowIndex}`} className="py-4 first:pt-2 last:pb-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p dir="auto" className="text-[15px] font-bold text-ink">
                        <span dir="ltr" className="tabular-nums text-ink-muted">{rowIndex + 1}.</span> {rowTitle}
                      </p>
                      <p className="mt-0.5 text-[13px] text-ink-muted">
                        Pack: {item.pack_size || 'Confirm with store'}
                        <span aria-hidden="true"> · </span>
                        Confidence: <span className="tabular-nums font-semibold text-ink-secondary">{confidencePct}%</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-ink-secondary">Qty:</span>
                      <div className="inline-flex items-center rounded-lg border border-line-strong bg-canvas">
                        <button
                          type="button"
                          onClick={() => updateRowQty(rowIndex, -1)}
                          aria-label={`Decrease quantity for row ${rowIndex + 1}`}
                          className="flex h-8 w-8 items-center justify-center rounded-l-lg text-ink-secondary hover:bg-surface hover:text-ink"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums min-w-[32px] text-center text-[13.5px] font-bold text-ink">
                          {confirmedQty ?? '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateRowQty(rowIndex, 1)}
                          aria-label={`Increase quantity for row ${rowIndex + 1}`}
                          className="flex h-8 w-8 items-center justify-center rounded-r-lg text-ink-secondary hover:bg-surface hover:text-ink"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {matches.length > 0 ? (
                    <div className="mt-3 space-y-2.5">
                      {matches.map((product) => {
                        const tier = classifyPackTier(product);
                        const addKey = `${rowIndex}-${product.id}`;
                        const wasAdded = Boolean(addedKeys[addKey]);
                        const disabled = !confirmedQty || product.available === false || !product.id;

                        return (
                          <div
                            key={product.id || product.name}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-4 py-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p dir="auto" className="truncate text-[14px] font-semibold text-ink">
                                {product.name}
                              </p>
                              <p className="mt-0.5 text-[13px] text-ink-muted">
                                <span className="tabular-nums font-bold text-brass">
                                  {formatOMR(product.price_omr)}
                                </span>
                                <span aria-hidden="true"> · </span>
                                {product.pack_size || getPackTierLabel(tier)}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => handleConfirmAdd(rowIndex, product)}
                              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                                wasAdded
                                  ? 'bg-forest-soft text-forest'
                                  : 'bg-forest text-white hover:bg-forest-hover'
                              }`}
                            >
                              {wasAdded ? (
                                <>
                                  <Check className="h-4 w-4" aria-hidden="true" />
                                  Added
                                </>
                              ) : confirmedQty ? (
                                `Confirm & add ×${confirmedQty}`
                              ) : (
                                'Set qty first'
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-3 rounded-xl bg-warning-soft px-4 py-2.5 text-[13px] font-medium text-warning">
                      No reliable catalogue match found. Search the Catalogue tab or confirm manually.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {result.overall_note && items.length > 0 && (
          <p className="mt-4 border-t border-line pt-3 text-[13px] text-ink-secondary">
            {result.overall_note}
          </p>
        )}
      </div>
    </section>
  );
}
