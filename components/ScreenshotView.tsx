'use client';

import { useEffect, useRef, useState } from 'react';
import type { BackendStatus, Product, ScreenshotParseResponse } from '@/lib/wholesale-types';
import { validateScreenshotFile } from '@/lib/wholesale-utils';
import { ScreenshotReviewCard } from './ScreenshotReviewCard';
import { AlertCircle, ImageUp, Upload } from 'lucide-react';

interface ScreenshotViewProps {
  backendStatus: BackendStatus;
  busy: boolean;
  lastResult: ScreenshotParseResponse | null;
  lastFileName: string | null;
  lastError: string | null;
  onUploadScreenshot: (file: File) => void;
  onAddConfirmed: (product: Product, qty: number) => void;
  onOpenBackendModal: () => void;
}

export function ScreenshotView({
  backendStatus,
  busy,
  lastResult,
  lastFileName,
  lastError,
  onUploadScreenshot,
  onAddConfirmed,
  onOpenBackendModal,
}: ScreenshotViewProps) {
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = (file: File) => {
    const check = validateScreenshotFile(file);
    if (!check.valid) {
      setLocalError(check.error || 'Unsupported file.');
      return;
    }
    setLocalError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    onUploadScreenshot(file);
  };

  const displayError = localError || lastError;

  return (
    <div className="souq-scroll h-full overflow-y-auto bg-canvas px-4 py-7 sm:px-7">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <p className="text-[13.5px] font-semibold text-brass">
            Order Screenshot Extraction
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-ink">
            Read an order screenshot
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
            Upload a WhatsApp list, handwritten sheet, or invoice photo. The backend extracts visible items and proposes catalogue matches for you to confirm before adding to the draft.
          </p>
        </div>

        {!backendStatus.screenshotEnabled && (
          <div className="vip-card flex flex-col items-start justify-between gap-4 rounded-xl border border-warning/35 bg-warning-soft px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
              <p className="text-[14px] leading-relaxed text-ink">
                {backendStatus.state === 'offline'
                  ? `Backend is unreachable at ${backendStatus.baseUrl}. Connect FastAPI to enable screenshot extraction.`
                  : 'Screenshot OCR is not configured on the backend yet. Set GEMINI_API_KEY in backend/.env and retry.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenBackendModal}
              className="shrink-0 whitespace-nowrap rounded-lg border border-warning/40 bg-surface px-4 py-2 text-[13.5px] font-semibold text-ink hover:bg-surface-muted"
            >
              Check status
            </button>
          </div>
        )}

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className={`vip-card flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
            dragging
              ? 'border-forest bg-forest-soft'
              : 'border-line-strong bg-surface'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-soft text-forest">
            {busy ? (
              <span
                aria-hidden="true"
                className="h-6 w-6 animate-spin rounded-full border-2 border-line-strong border-t-forest"
              />
            ) : (
              <ImageUp className="h-6 w-6" aria-hidden="true" />
            )}
          </div>

          <h2 className="mt-4 text-[17px] font-bold text-ink">
            {busy
              ? 'Reading visible order rows and matching catalogue…'
              : 'Drop an order screenshot here'}
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            JPG, PNG, WebP, or HEIC · maximum 8 MB
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-[14px] font-semibold text-white shadow-xs transition-colors hover:bg-forest-hover disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Choose image
          </button>
        </div>

        {displayError && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-[14px] font-medium text-danger">
            {displayError}
          </div>
        )}

        {(previewUrl || lastResult) && (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
            {previewUrl && (
              <div className="overflow-hidden rounded-xl border border-line bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt={lastFileName || 'Uploaded order screenshot preview'}
                  className="max-h-72 w-full object-contain bg-surface-muted"
                />
                <p className="truncate border-t border-line px-3 py-2 text-[11px] text-ink-muted">
                  {lastFileName || 'Uploaded screenshot'}
                </p>
              </div>
            )}

            {lastResult && (
              <div className={previewUrl ? '' : 'lg:col-span-2'}>
                <ScreenshotReviewCard
                  result={lastResult}
                  onAddConfirmed={onAddConfirmed}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
