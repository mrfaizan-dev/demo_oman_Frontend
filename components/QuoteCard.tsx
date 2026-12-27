'use client';

import type { OrderQuote } from '@/lib/wholesale-types';
import { formatOMR } from '@/lib/wholesale-utils';
import { ReceiptText } from 'lucide-react';

interface QuoteCardProps {
  quote: OrderQuote;
  title?: string;
}

export function QuoteCard({ quote, title = 'Order quote' }: QuoteCardProps) {
  const notes = [quote.delivery_note, quote.price_note, quote.availability_note]
    .filter((note): note is string => Boolean(note && note.trim()))
    .join(' ');

  return (
    <section className="vip-card w-full overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-brass-soft/70 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <ReceiptText className="h-4.5 w-4.5 text-brass" aria-hidden="true" />
          <h4 className="text-[15px] font-bold text-ink">
            {title}
            <span className="ml-2 text-[13.5px] font-medium text-ink-secondary">· مسودة الحساب</span>
          </h4>
        </div>
        <span className="text-[12.5px] font-semibold text-brass">Draft estimate</span>
      </div>

      <div className="p-5">
        <p className="text-[13.5px] text-ink-secondary">
          Calculated from catalogue product IDs and requested quantities. Store confirmation is required.
        </p>

        <div className="mt-4 divide-y divide-line">
          {(quote.items || []).map((item, idx) => (
            <div
              key={`${item.product_id || item.name}-${idx}`}
              className="flex items-baseline justify-between gap-4 py-2.5 text-[14px]"
            >
              <div className="min-w-0">
                <span dir="ltr" className="tabular-nums mr-1.5 font-bold text-forest">
                  {item.quantity} ×
                </span>
                <span dir="auto" className="font-semibold text-ink">
                  {item.name}
                </span>
                {item.pack_size && (
                  <span className="ml-1.5 text-[13px] text-ink-muted">· {item.pack_size}</span>
                )}
              </div>
              <span className="tabular-nums shrink-0 font-bold text-ink">
                {formatOMR(item.line_total_omr)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2 border-t border-line pt-4 text-[14px]">
          <div className="flex items-center justify-between text-ink-secondary">
            <span>Subtotal</span>
            <span className="tabular-nums font-semibold text-ink">
              {formatOMR(quote.subtotal_omr)}
            </span>
          </div>
          <div className="flex items-center justify-between text-ink-secondary">
            <span>Delivery{quote.city ? ` (${quote.city})` : ''}</span>
            <span className="tabular-nums font-semibold text-ink">
              {quote.delivery_fee_omr == null
                ? 'Confirm with store'
                : formatOMR(quote.delivery_fee_omr)}
            </span>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-3 text-[16px] font-bold">
            <span className="text-ink">
              {quote.grand_total_omr == null ? 'Subtotal (delivery pending)' : 'Estimated total'}
            </span>
            <span className="tabular-nums text-[19px] font-bold text-brass">
              {quote.grand_total_omr == null
                ? formatOMR(quote.subtotal_omr)
                : formatOMR(quote.grand_total_omr)}
            </span>
          </div>
        </div>

        {notes && (
          <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-[13px] leading-relaxed text-ink-secondary">
            {notes}
          </p>
        )}
      </div>
    </section>
  );
}
