export type PackTier = 'full' | 'half' | 'fifth' | 'standard';

export type WorkspaceTab = 'chat' | 'catalogue' | 'screenshot' | 'support';

export interface Product {
  id: string;
  name: string;
  price_omr: number | string | null;
  pack_size?: string | null;
  category?: string | null;
  origin?: string | null;
  is_half_box?: boolean;
  available?: boolean | null;
  image_url?: string | null;
  product_url?: string | null;
  unit?: string | null;
  description?: string | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface HealthResponse {
  status?: string;
  llm_configured?: boolean;
  [key: string]: unknown;
}

export interface DemoInfoResponse {
  screenshot_ocr_configured?: boolean;
  demo_mode?: boolean;
  store_name?: string;
  [key: string]: unknown;
}

export interface CatalogueStatusResponse {
  available?: boolean;
  product_count?: number;
  message?: string;
  [key: string]: unknown;
}

export interface ProductsResponse {
  Products?: Product[];
  products?: Product[];
  total?: number;
  count?: number;
  [key: string]: unknown;
}

export interface ChatTaskResponse {
  Task_ID?: string;
  task_id?: string;
  status?: string;
}

export interface QuoteLineItem {
  product_id?: string;
  name: string;
  quantity: number;
  unit_price_omr?: number | string | null;
  line_total_omr: number | string;
  pack_size?: string | null;
}

export interface OrderQuote {
  items: QuoteLineItem[];
  subtotal_omr: number | string;
  delivery_fee_omr: number | string | null;
  grand_total_omr: number | string | null;
  delivery_note?: string | null;
  price_note?: string | null;
  availability_note?: string | null;
  city?: string | null;
}

export interface ChatResultPayload {
  Answer?: string;
  answer?: string;
  Products?: Product[];
  products?: Product[];
  Quote?: OrderQuote | null;
  quote?: OrderQuote | null;
}

export interface TaskResultResponse {
  status: 'Pending' | 'Processing' | 'Queued' | 'Completed' | 'Failed' | string;
  data?: ChatResultPayload;
  error?: string;
}

export interface QuoteRequest {
  items: Array<{ product_id: string; quantity: number }>;
  city: string;
}

export interface QuoteResponse {
  quote: OrderQuote;
}

export interface DraftRequest extends QuoteRequest {
  customer_name: string | null;
  phone: string | null;
}

export interface DraftResponse {
  draft_id: string;
  status?: string;
  message?: string;
  quote?: OrderQuote;
}

export interface ScreenshotItem {
  screenshot_product_text?: string;
  quantity?: number | null;
  pack_size?: string | null;
  extraction_confidence?: number | null;
  catalogue_matches?: Product[];
  note?: string | null;
}

export interface ScreenshotParseResponse {
  items?: ScreenshotItem[];
  overall_note?: string | null;
}

export type BackendConnectionState = 'checking' | 'online' | 'degraded' | 'offline';

export interface BackendStatus {
  state: BackendConnectionState;
  baseUrl: string;
  healthOk: boolean;
  llmConfigured: boolean;
  catalogueAvailable: boolean;
  catalogueCount: number | null;
  catalogueError: string | null;
  screenshotEnabled: boolean;
  errorMessage: string | null;
  lastCheckedAt: string | null;
}

export type ChatMessageKind =
  | 'text'
  | 'error'
  | 'products'
  | 'quote'
  | 'screenshot';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  kind: ChatMessageKind;
  text: string;
  createdAt: string;
  products?: Product[];
  productsHeading?: string;
  quote?: OrderQuote;
  screenshotResult?: ScreenshotParseResponse;
  screenshotPreviewUrl?: string;
  screenshotFileName?: string;
}

export interface QuickAction {
  id: string;
  label: string;
  labelAr?: string;
  prompt?: string;
  action: 'chat' | 'browse' | 'screenshot' | 'support';
  group: 'explore' | 'order';
}
