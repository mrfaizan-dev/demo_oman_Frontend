'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { BackendStatus, CartItem, PackTier, Product } from '@/lib/wholesale-types';
import { createWholesaleClient } from '@/lib/wholesale-api';
import { classifyPackTier } from '@/lib/wholesale-utils';
import { ProductCard } from './ProductCard';
import { AlertCircle, RefreshCw, Search, X } from 'lucide-react';

interface CatalogueViewProps {
  backendStatus: BackendStatus;
  cartMap: Map<string, CartItem>;
  onAddToCart: (product: Product, qty: number) => void;
  onChangeQuantity: (productId: string, delta: number) => void;
  onOpenBackendModal: () => void;
}

type PackFilter = 'all' | PackTier | 'available';

const FILTER_OPTIONS: Array<{ id: PackFilter; label: string }> = [
  { id: 'all', label: 'All packs' },
  { id: 'full', label: 'Full carton' },
  { id: 'half', label: 'Half carton' },
  { id: 'fifth', label: '1/5 box' },
  { id: 'available', label: 'Listed available' },
];

export function CatalogueView({
  backendStatus,
  cartMap,
  onAddToCart,
  onChangeQuantity,
  onOpenBackendModal,
}: CatalogueViewProps) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<PackFilter>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadedMode, setLoadedMode] = useState<'all' | 'search'>('all');

  const client = useMemo(
    () => createWholesaleClient(backendStatus.baseUrl),
    [backendStatus.baseUrl]
  );

  const loadProducts = useCallback(
    async (searchText: string) => {
      setLoading(true);
      setError(null);
      try {
        const trimmed = searchText.trim();
        if (trimmed) {
          const results = await client.searchProducts(trimmed, 40);
          setProducts(results);
          setLoadedMode('search');
        } else {
          const results = await client.getProducts(142);
          setProducts(results);
          setLoadedMode('all');
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load products from the FastAPI backend.'
        );
        setProducts([]);
      } finally {
        setLoading(false);
      }
    },
    [client]
  );

  useEffect(() => {
    let active = true;
    client
      .getProducts(142)
      .then((results) => {
        if (!active) return;
        setProducts(results);
        setLoadedMode('all');
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load products from the FastAPI backend.'
        );
        setProducts([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [client]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'available') return product.available === true;
      return classifyPackTier(product) === activeFilter;
    });
  }, [products, activeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadProducts(query);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      {/* Search & filter toolbar */}
      <div className="shrink-0 border-b border-line bg-surface px-4 py-5 sm:px-7">
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-semibold text-ink">
                Store catalogue
              </h1>
              <p className="mt-0.5 text-[13.5px] text-ink-secondary">
                Live products from <span className="font-semibold text-forest">GET /products</span>
                {backendStatus.catalogueCount != null && (
                  <span className="tabular-nums"> · {backendStatus.catalogueCount} items in file</span>
                )}
              </p>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="flex w-full items-center gap-2 sm:w-auto sm:min-w-[350px]"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Arabic or English… (تفاح, banana)"
                  className="w-full rounded-xl border border-line-strong bg-canvas/60 py-2.5 pl-10 pr-9 text-[14px] text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery('');
                      void loadProducts('');
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="shrink-0 whitespace-nowrap rounded-xl bg-forest px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-forest-hover disabled:opacity-50"
              >
                Search
              </button>
            </form>
          </div>

          {/* Interactive segmented pack-size filter buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-surface-muted p-1">
              {FILTER_OPTIONS.map((option) => {
                const active = activeFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setActiveFilter(option.id)}
                    className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${
                      active
                        ? 'bg-forest text-white shadow-xs'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {!loading && !error && (
              <span className="tabular-nums text-[13.5px] font-medium text-ink-secondary">
                Showing {filteredProducts.length}{' '}
                {loadedMode === 'search'
                  ? filteredProducts.length === 1
                    ? 'result'
                    : 'results'
                  : filteredProducts.length === 1
                    ? 'item'
                    : 'items'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Results body */}
      <div className="souq-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-5xl">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-line bg-surface"
                >
                  <div className="aspect-[4/3] animate-pulse bg-surface-muted" />
                  <div className="space-y-2.5 p-3.5">
                    <div className="h-3 w-1/2 animate-pulse rounded bg-surface-muted" />
                    <div className="h-4 w-4/5 animate-pulse rounded bg-surface-muted" />
                    <div className="h-8 w-full animate-pulse rounded-lg bg-surface-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="vip-card mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8 text-center">
              <AlertCircle className="mx-auto h-7 w-7 text-warning" aria-hidden="true" />
              <h2 className="mt-3 text-[17px] font-bold text-ink">
                Unable to load live catalogue
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
                {error}
              </p>
              <p className="mt-2 text-[13px] text-ink-muted">
                No placeholder products or invented prices are shown when the backend is offline.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void loadProducts(query)}
                  className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-forest-hover"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry connection
                </button>
                <button
                  type="button"
                  onClick={onOpenBackendModal}
                  className="rounded-xl border border-line-strong px-5 py-2.5 text-[14px] font-semibold text-ink transition-colors hover:bg-surface-muted"
                >
                  Configure backend URL
                </button>
              </div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="vip-card mx-auto max-w-md rounded-2xl border border-line bg-surface p-8 text-center">
              <p className="text-[16px] font-bold text-ink">No matching products</p>
              <p className="mt-1.5 text-[14px] text-ink-secondary">
                Try another search term or switch the pack-size filter back to All packs.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveFilter('all');
                  if (query) {
                    setQuery('');
                    void loadProducts('');
                  }
                }}
                className="mt-5 rounded-xl border border-line-strong px-5 py-2.5 text-[14px] font-semibold text-ink hover:bg-surface-muted"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id || product.name}
                  product={product}
                  cartQuantity={cartMap.get(product.id)?.quantity ?? 0}
                  onAdd={onAddToCart}
                  onChangeQuantity={onChangeQuantity}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
