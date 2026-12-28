'use client';

import { useState } from 'react';
import type { BackendStatus } from '@/lib/wholesale-types';
import { DEFAULT_LOCAL_API_BASE, validateBackendUrl } from '@/lib/wholesale-utils';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, RefreshCw, Server, X, XCircle } from 'lucide-react';

interface BackendModalProps {
  open: boolean;
  onClose: () => void;
  status: BackendStatus;
  onApplyBaseUrl: (url: string) => void;
  onRetry: () => void;
}

export function BackendModal({
  open,
  onClose,
  status,
  onApplyBaseUrl,
  onRetry,
}: BackendModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="backend-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
          />

          <BackendModalBody
            key={status.baseUrl}
            onClose={onClose}
            status={status}
            onApplyBaseUrl={onApplyBaseUrl}
            onRetry={onRetry}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

function BackendModalBody({
  onClose,
  status,
  onApplyBaseUrl,
  onRetry,
}: Omit<BackendModalProps, 'open'>) {
  const [urlDraft, setUrlDraft] = useState(status.baseUrl);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const check = validateBackendUrl(urlDraft);
    if (!check.valid) {
      setValidationError(check.error || 'Enter a valid server URL.');
      return;
    }
    setValidationError(null);
    onApplyBaseUrl(check.normalized);
  };

  return (
    <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Server className="h-5 w-5 text-forest" aria-hidden="true" />
                <h2 id="backend-modal-title" className="text-[17px] font-bold text-ink">
                  Server Settings
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close server settings"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            {/* Connection checks */}
            <div className="mt-4 divide-y divide-line rounded-xl border border-line bg-canvas px-4 py-1 text-[13px]">
              <StatusRow
                label="Server"
                ok={status.healthOk}
                detail={status.healthOk ? 'Online' : 'Server offline'}
              />
              <StatusRow
                label="Catalogue"
                ok={status.catalogueAvailable}
                detail={
                  status.catalogueAvailable
                    ? `${status.catalogueCount ?? 0} products loaded`
                    : 'Unavailable'
                }
              />
              <StatusRow
                label="Screenshot OCR"
                ok={status.screenshotEnabled}
                detail={status.screenshotEnabled ? 'Ready' : 'Unavailable'}
              />
              <StatusRow
                label="Assistant"
                ok={status.llmConfigured}
                detail={status.llmConfigured ? 'Ready' : 'Unavailable'}
              />
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="backend-base-url"
                  className="mb-1.5 block text-[13.5px] font-semibold text-ink"
                >
                  Server URL
                </label>
                <input
                  id="backend-base-url"
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://"
                  className="w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-forest focus:outline-none"
                />
                {validationError && (
                  <p className="mt-1.5 text-[13px] font-medium text-danger">{validationError}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setUrlDraft(DEFAULT_LOCAL_API_BASE);
                    setValidationError(null);
                  }}
                  className="text-[13px] font-semibold text-ink-secondary underline-offset-2 hover:text-forest hover:underline"
                >
                  Reset default
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong px-4 py-2 text-[13.5px] font-semibold text-ink transition-colors hover:bg-surface-muted"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Retry
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-forest px-5 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-forest-hover"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
    </motion.div>
  );
}

function StatusRow({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="flex items-center gap-2">
        {ok ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
        ) : (
          <XCircle className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        )}
        <span className="font-semibold text-ink">{label}</span>
      </div>
      <span className="truncate text-right text-[12.5px] text-ink-secondary">{detail}</span>
    </div>
  );
}
