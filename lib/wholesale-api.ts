import type {
  CatalogueStatusResponse,
  ChatResultPayload,
  ChatTaskResponse,
  DemoInfoResponse,
  DraftRequest,
  DraftResponse,
  HealthResponse,
  Product,
  ProductsResponse,
  QuoteRequest,
  QuoteResponse,
  ScreenshotParseResponse,
  TaskResultResponse,
} from './wholesale-types';
import { normalizeBaseUrl, normalizeProduct } from './wholesale-utils';

export class WholesaleApiError extends Error {
  status?: number;
  url: string;
  isNetworkError: boolean;

  constructor(message: string, url: string, options?: { status?: number; isNetworkError?: boolean }) {
    super(message);
    this.name = 'WholesaleApiError';
    this.status = options?.status;
    this.url = url;
    this.isNetworkError = Boolean(options?.isNetworkError);
  }
}

async function apiFetch<T>(
  url: string,
  baseUrl: string,
  options: RequestInit = {},
  timeoutMs = 20000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;

  try {
    response = await fetch(url, {
      ...options,
      signal: options.signal ?? controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new WholesaleApiError(
        `Request timed out while contacting ${baseUrl}. Check that FastAPI is responding.`,
        url,
        { isNetworkError: true }
      );
    }
    throw new WholesaleApiError(
      `Cannot reach the backend at ${baseUrl}. Ensure FastAPI is running and CORS allows this origin.`,
      url,
      { isNetworkError: true }
    );
  } finally {
    clearTimeout(timer);
  }

  let payload: Record<string, unknown> = {};
  try {
    const json = await response.json();
    if (json && typeof json === 'object') {
      payload = json as Record<string, unknown>;
    }
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const detail =
      (typeof payload.detail === 'string' && payload.detail) ||
      (typeof payload.error === 'string' && payload.error) ||
      (typeof payload.message === 'string' && payload.message) ||
      `Request failed (${response.status}).`;
    throw new WholesaleApiError(detail, url, { status: response.status });
  }

  return payload as T;
}

function extractProductList(payload: ProductsResponse): Product[] {
  const raw = Array.isArray(payload.Products)
    ? payload.Products
    : Array.isArray(payload.products)
      ? payload.products
      : [];
  return raw.map(normalizeProduct);
}

const KNOWN_PROXIED_ORIGIN = 'https://demo-oman-production.up.railway.app';

function shouldUseSameOriginProxy(baseUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  const envBase = process.env.NEXT_PUBLIC_WHOLESALE_API_BASE_URL
    ? normalizeBaseUrl(process.env.NEXT_PUBLIC_WHOLESALE_API_BASE_URL)
    : '';
  try {
    const parsed = new URL(baseUrl);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return false;
    }
  } catch {
    return false;
  }
  return baseUrl === envBase || baseUrl === KNOWN_PROXIED_ORIGIN;
}

export function createWholesaleClient(rawBaseUrl: string) {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const useProxy = shouldUseSameOriginProxy(baseUrl);
  const targetBase = useProxy ? '/api/wholesale' : baseUrl;

  return {
    baseUrl,

    getHealth(): Promise<HealthResponse> {
      return apiFetch<HealthResponse>(`${targetBase}/health`, baseUrl, {}, 12000);
    },

    getDemoInfo(): Promise<DemoInfoResponse> {
      return apiFetch<DemoInfoResponse>(`${targetBase}/demo/info`, baseUrl, {}, 12000);
    },

    getCatalogueStatus(): Promise<CatalogueStatusResponse> {
      return apiFetch<CatalogueStatusResponse>(`${targetBase}/catalogue/status`, baseUrl, {}, 12000);
    },

    async getProducts(limit = 48): Promise<Product[]> {
      const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
      const res = await apiFetch<ProductsResponse>(`${targetBase}/products?limit=${safeLimit}`, baseUrl);
      return extractProductList(res);
    },

    async searchProducts(query: string, limit = 24): Promise<Product[]> {
      const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
      const url = `${targetBase}/products/search?q=${encodeURIComponent(query.trim())}&limit=${safeLimit}`;
      const res = await apiFetch<ProductsResponse>(url, baseUrl);
      return extractProductList(res);
    },

    sendChat(query: string, threadId: string): Promise<ChatTaskResponse> {
      return apiFetch<ChatTaskResponse>(`${targetBase}/chat`, baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, thread_id: threadId }),
      });
    },

    getTaskResult(taskId: string): Promise<TaskResultResponse> {
      return apiFetch<TaskResultResponse>(
        `${targetBase}/result/${encodeURIComponent(taskId)}`,
        baseUrl,
        {},
        15000
      );
    },

    async pollChatResult(taskId: string, timeoutMs = 90000): Promise<ChatResultPayload> {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        const result = await this.getTaskResult(taskId);
        if (result.status === 'Completed') {
          return result.data || {};
        }
        if (result.status === 'Failed') {
          throw new WholesaleApiError(
            result.error || 'The assistant could not complete this request.',
            `${targetBase}/result/${encodeURIComponent(taskId)}`
          );
        }
        await new Promise((resolve) => setTimeout(resolve, 550));
      }
      throw new WholesaleApiError(
        'The reply took too long to arrive. Please try again.',
        `${targetBase}/result/${encodeURIComponent(taskId)}`
      );
    },

    createQuote(payload: QuoteRequest): Promise<QuoteResponse> {
      return apiFetch<QuoteResponse>(`${targetBase}/orders/quote`, baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    },

    createDraft(payload: DraftRequest): Promise<DraftResponse> {
      return apiFetch<DraftResponse>(`${targetBase}/orders/draft`, baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    },

    parseScreenshot(file: File): Promise<ScreenshotParseResponse> {
      const form = new FormData();
      form.append('file', file);
      return apiFetch<ScreenshotParseResponse>(
        `${targetBase}/orders/parse-screenshot`,
        baseUrl,
        {
          method: 'POST',
          body: form,
        },
        60000
      );
    },
  };
}
