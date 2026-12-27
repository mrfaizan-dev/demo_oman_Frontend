'use client';

import { useState } from 'react';
import type { Product } from '@/lib/wholesale-types';
import {
  classifyPackTier,
  formatOMR,
  getAvailabilityMeta,
  getPackTierLabel,
  safeHttpsUrl,
  safeImageUrl,
} from '@/lib/wholesale-utils';
import { Apple, Carrot, ExternalLink, Leaf, Minus, Package, Plus } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  cartQuantity: number;
  onAdd: (product: Product, qty: number) => void;
  onChangeQuantity: (productId: string, delta: number) => void;
  compact?: boolean;
}

function getCategoryVisual(category?: string | null, name?: string | null) {
  const text = `${category || ''} ${name || ''}`.toLowerCase();
  if (/apple|banana|fruit|berry|straw|grape|mango|orange|lemon|melon|kiwi|تفاح|موز|فراولة|فواكه|عنب|برتقال|مانجو/.test(text)) {
    return {
      bg: 'bg-gradient-to-br from-[#FEF4DC] via-[#FAECD0] to-[#F3E1BE]',
      iconWrap: 'bg-white/80 text-[#945B0B]',
      label: 'text-[#6E4409]',
      Icon: Apple,
    };
  }
  if (/tomato|onion|potato|veg|carrot|cucumber|pepper|chili|طماطم|بصل|خضار|خضروات|بطاطس|خيار|فلفل/.test(text)) {
    return {
      bg: 'bg-gradient-to-br from-[#E6F4EC] via-[#D8EDE1] to-[#C8E4D4]',
      iconWrap: 'bg-white/85 text-[#0E563E]',
      label: 'text-[#0C4432]',
      Icon: Carrot,
    };
  }
  if (/herb|mint|coriander|parsley|lettuce|spinach|leaf|ورقيات|نعناع|بقدونس|خس|كزبرة/.test(text)) {
    return {
      bg: 'bg-gradient-to-br from-[#EAF5E8] via-[#DCEFD9] to-[#CBE6C7]',
      iconWrap: 'bg-white/85 text-[#226232]',
      label: 'text-[#1B4D27]',
      Icon: Leaf,
    };
  }
  return {
    bg: 'bg-gradient-to-br from-[#EBF0EE] via-[#E1E9E5] to-[#D4E0DA]',
    iconWrap: 'bg-white/85 text-[#174A38]',
    label: 'text-[#264136]',
    Icon: Package,
  };
}

export function ProductCard({
  product,
  cartQuantity,
  onAdd,
  onChangeQuantity,
  compact = false,
}: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = safeImageUrl(product.image_url);
  const externalUrl = safeHttpsUrl(product.product_url);
  const packTier = classifyPackTier(product);
  const packTierLabel = getPackTierLabel(packTier);
  const availability = getAvailabilityMeta(product.available);
  const isUnavailable = product.available === false || !product.id;
  const showImage = Boolean(imageUrl && !imageFailed);

  const normalizedPack = (product.pack_size || '').toLowerCase();
  const packAlreadyDescribesTier =
    (packTier === 'half' &&
      (normalizedPack.includes('half') || normalizedPack.includes('نصف') || normalizedPack.includes('1/2'))) ||
    (packTier === 'fifth' &&
      (normalizedPack.includes('1/5') || normalizedPack.includes('fifth') || normalizedPack.includes('خمس'))) ||
    (packTier === 'full' &&
      (normalizedPack.includes('full') ||
        normalizedPack.includes('carton') ||
        normalizedPack.includes('كرتون') ||
        normalizedPack.includes('box')));

  const packDetails = [
    product.pack_size || product.category || null,
    packTier !== 'standard' && !packAlreadyDescribesTier ? packTierLabel : null,
  ]
    .filter((value, index, arr) => value && arr.indexOf(value) === index)
    .join(' · ');

  const visual = getCategoryVisual(product.category, product.name);
  const CategoryIcon = visual.Icon;

  return (
    <article className="vip-card vip-card-hover group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/30">
      <div
        className={`relative w-full overflow-hidden ${
          showImage ? 'aspect-[4/3] bg-surface-muted' : compact ? 'aspect-[16/8]' : 'aspect-[16/9]'
        }`}
      >
        {showImage ? (
          // Dynamic external URLs from the FastAPI product catalogue use standard img with referrerPolicy
          // so arbitrary store CDNs never trigger Next.js remotePatterns errors on Vercel.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className={`flex h-full w-full flex-col items-center justify-center gap-2 px-3 text-center ${visual.bg}`}>
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl shadow-xs ${visual.iconWrap}`}>
              <CategoryIcon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <span className={`line-clamp-1 text-[12.5px] font-semibold ${visual.label}`}>
              {product.category || 'Fresh produce'}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        {/* Clean unboxed pack metadata */}
        <p className="truncate text-[13px] font-medium text-ink-muted">
          {packDetails || 'Store pack'}
        </p>

        <h3
          dir="auto"
          className="mt-1 line-clamp-2 min-h-[2.6rem] text-[15px] font-semibold leading-snug text-ink"
        >
          {product.name}
        </h3>

        <div className="mt-3 flex flex-col gap-0.5 border-t border-line pt-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
          <span className="tabular-nums whitespace-nowrap text-[17px] font-bold text-brass">
            {formatOMR(product.price_omr)}
          </span>
          <span
            className={`whitespace-nowrap text-[12.5px] font-semibold ${
              availability.tone === 'unavailable'
                ? 'text-danger'
                : availability.tone === 'confirm'
                  ? 'text-forest'
                  : 'text-warning'
            }`}
            title={availability.label}
          >
            {availability.shortLabel}
          </span>
        </div>

        <div className="mt-3.5 flex items-center gap-2">
          {cartQuantity > 0 && !isUnavailable ? (
            <div className="flex flex-1 items-center justify-between rounded-xl border border-forest/30 bg-forest-soft px-1.5 py-1">
              <button
                type="button"
                onClick={() => onChangeQuantity(product.id, -1)}
                aria-label={`Decrease quantity for ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-forest transition-colors hover:bg-surface"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="tabular-nums text-[13.5px] font-bold text-forest">
                {cartQuantity} in draft
              </span>
              <button
                type="button"
                onClick={() => onChangeQuantity(product.id, 1)}
                aria-label={`Increase quantity for ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-forest transition-colors hover:bg-surface"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isUnavailable}
              onClick={() => onAdd(product, 1)}
              className="flex-1 whitespace-nowrap rounded-xl bg-forest px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-forest-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted"
            >
              {isUnavailable ? 'Unavailable' : 'Add to draft'}
            </button>
          )}

          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View ${product.name} in store`}
              title="Open product link"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line-strong text-ink-secondary transition-colors hover:border-forest hover:bg-forest-soft hover:text-forest"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
