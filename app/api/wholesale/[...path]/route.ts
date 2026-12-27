import { NextRequest, NextResponse } from 'next/server';

const DEFAULT_UPSTREAM_BASE = 'https://demo-oman-production.up.railway.app';

const EXACT_GET_PATHS = new Set([
  'health',
  'demo/info',
  'catalogue/status',
  'products',
  'products/search',
]);

const EXACT_POST_PATHS = new Set([
  'chat',
  'orders/quote',
  'orders/draft',
  'orders/parse-screenshot',
]);

const RESULT_TASK_ID_RE = /^[A-Za-z0-9._-]{1,128}$/;

function getUpstreamBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_WHOLESALE_API_BASE_URL?.trim() ||
    DEFAULT_UPSTREAM_BASE;
  const cleaned = configured.replace(/\/+$/, '');
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return DEFAULT_UPSTREAM_BASE;
    }
    return parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, ''));
  } catch {
    return DEFAULT_UPSTREAM_BASE;
  }
}

function isAllowedRoute(method: string, segments: string[]): boolean {
  if (!segments.length || segments.some((s) => !s || s === '.' || s === '..')) {
    return false;
  }
  const joined = segments.join('/');
  if (method === 'GET') {
    if (EXACT_GET_PATHS.has(joined)) return true;
    if (segments.length === 2 && segments[0] === 'result' && RESULT_TASK_ID_RE.test(segments[1])) {
      return true;
    }
    return false;
  }
  if (method === 'POST') {
    return EXACT_POST_PATHS.has(joined);
  }
  return false;
}

function buildSafeSearch(req: NextRequest, joinedPath: string): string {
  const incoming = req.nextUrl.searchParams;
  const out = new URLSearchParams();

  if (joinedPath === 'products') {
    const limit = incoming.get('limit');
    if (limit && /^\d{1,3}$/.test(limit)) {
      out.set('limit', limit);
    }
  } else if (joinedPath === 'products/search') {
    const q = incoming.get('q');
    if (q !== null) out.set('q', q.slice(0, 200));
    const limit = incoming.get('limit');
    if (limit && /^\d{1,3}$/.test(limit)) {
      out.set('limit', limit);
    }
  }

  const qs = out.toString();
  return qs ? `?${qs}` : '';
}

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const method = req.method.toUpperCase();

  if (!isAllowedRoute(method, path)) {
    return NextResponse.json(
      { detail: 'Unsupported Wholesale Souq endpoint.' },
      { status: 404 }
    );
  }

  const joined = path.join('/');
  const upstreamBase = getUpstreamBaseUrl();
  const targetUrl = `${upstreamBase}/${path.map(encodeURIComponent).join('/')}${buildSafeSearch(req, joined)}`;

  const timeoutMs = joined === 'orders/parse-screenshot' ? 60000 : 25000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let body: BodyInit | undefined;
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (method === 'POST') {
      if (joined === 'orders/parse-screenshot') {
        const incomingForm = await req.formData();
        const file = incomingForm.get('file');
        if (!file || typeof file === 'string') {
          return NextResponse.json(
            { detail: 'Missing screenshot image file.' },
            { status: 400 }
          );
        }
        const outForm = new FormData();
        outForm.append('file', file, file.name || 'screenshot.png');
        body = outForm;
      } else {
        const rawJson = await req.text();
        headers['Content-Type'] = 'application/json';
        body = rawJson || '{}';
      }
    }

    const upstreamRes = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: 'no-store',
      signal: controller.signal,
    });

    const contentType = upstreamRes.headers.get('content-type') || 'application/json';
    const responseText = await upstreamRes.text();

    return new NextResponse(responseText, {
      status: upstreamRes.status,
      headers: {
        'Content-Type': contentType.includes('json')
          ? 'application/json; charset=utf-8'
          : 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return NextResponse.json(
        { detail: 'Wholesale Souq backend request timed out.' },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { detail: 'Could not reach the Wholesale Souq FastAPI backend from the server.' },
      { status: 502 }
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, context);
}
