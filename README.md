<!-- Project: Wholesale Souq AI Order Desk | Author: Muhammad Faizan Raza -->

<div align="center">

<a href="https://ai-souq.vercel.app/">
  <img src="assets/hero-banner.gif" width="100%" alt="Wholesale Souq AI Order Desk: bilingual agentic AI commerce assistant in Arabic and English. Live demo at ai-souq.vercel.app">
</a>

# Wholesale Souq AI Order Desk

### Bilingual Agentic AI Commerce Assistant

**Arabic & English · Intelligent Product Discovery · Multimodal Order Intake**

<a href="https://ai-souq.vercel.app/">
  <img src="assets/live-demo-button.svg" width="340" alt="Open the live demo: ai-souq.vercel.app">
</a>

[Portfolio](https://mrfaizan-dev.vercel.app/) &nbsp;·&nbsp;
[LinkedIn](https://www.linkedin.com/in/mrfaizan-dev/) &nbsp;·&nbsp;
[GitHub](https://github.com/mrfaizan-dev/) &nbsp;·&nbsp;
[Backend code](https://github.com/alaisx-ai/demo-oman) &nbsp;·&nbsp;
[Frontend code](https://github.com/mrfaizan-dev/souq-ai)

![Python](https://img.shields.io/badge/Python-3.10+-0B4332?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0B4332?style=flat-square&logo=fastapi&logoColor=white)
![Pydantic](https://img.shields.io/badge/Pydantic-v2-0B4332?style=flat-square&logo=pydantic&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-08182A?style=flat-square&logo=langgraph&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-08182A?style=flat-square&logo=langchain&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-LLM-08182A?style=flat-square)
![Gemini](https://img.shields.io/badge/Gemini-Vision-08182A?style=flat-square&logo=googlegemini&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-19B889?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-19B889?style=flat-square&logo=typescript&logoColor=white)

</div>

---

## Contents

| Product | Engineering | Project |
|---|---|---|
| [Overview](#project-overview) | [AI architecture](#ai-architecture) | [Installation](#installation) |
| [Business problem](#business-problem) | [Workflow](#customer-to-order-workflow) | [Environment variables](#environment-variables) |
| [Solution and value](#solution-and-value) | [Agent and tools](#ai-agent-and-tool-calling) | [Running the app](#running-the-application) |
| [Main features](#main-features) | [Product discovery](#arabic-and-english-product-discovery) | [Tests](#automated-tests) |
| [Scope and limitations](#current-scope-and-limitations) | [Screenshot intake](#multimodal-screenshot-understanding) | [Security and reliability](#security-reliability-and-validation) |
| [Future work](#future-enhancements) | [Quotation logic](#order-quotation-and-calculation-logic) | [Background](#project-background) |
| [About the developer](#about-the-developer) | [API endpoints](#api-endpoints) | [Contact](#contact) |
| | [Technology stack](#technology-stack) | |
| | [Project structure](#project-structure) | |

---

## Project Overview

**Wholesale Souq AI Order Desk** is a working proof of concept for wholesale fruit and vegetable ordering in Oman. A customer writes in Arabic or English, finds real catalogue products, compares pack sizes, gets an exact quote in Omani Rial (OMR) and prepares a draft order. An optional path reads an order screenshot.

The key design decision: **the language model handles the conversation, while code handles the facts.** Products and prices come from a catalogue file, totals are computed with `Decimal`, and the customer confirms before a draft is prepared.

| Engineering capability | How this project shows it |
|---|---|
| **AI agents** | LangGraph agent with two LangChain tools and per-thread memory |
| **Python backend** | FastAPI service with Pydantic v2 models, background tasks and typed validation |
| **Multimodal AI** | Gemini screenshot extraction into structured, confirmable line items |
| **Deterministic business logic** | 3-decimal OMR arithmetic and explicit delivery and pack-size rules |
| **Resilience** | Product search and cards keep working without an LLM key or when the LLM call fails |
| **Full-stack delivery** | Next.js and TypeScript web app with an allow-listed API proxy, deployed on Vercel |

## Business Problem

Wholesale produce ordering often starts as a short, informal message. That creates specific risks:

- Customers switch between **Arabic and English** and use different names for the same item.
- A **full carton, a half box and a one-fifth pack** are different products with different prices.
- A forwarded **screenshot** may be unclear, or show prices that are no longer correct.
- A chatbot that **guesses** a price, stock level or delivery fee creates disputes.

## Solution and Value

| Need | Solution | Value |
|---|---|---|
| Order in either language | Bilingual assistant with Arabic and English aliases | Less friction for customers |
| Find the right item | Ranked catalogue search with pack-type constraints | Fewer wrong-product orders |
| Read a screenshot | Structured extraction followed by customer confirmation | Less retyping without blind trust |
| Trust the total | Prices re-read from the catalogue, `Decimal` arithmetic | Consistent, traceable quotes |
| Stay honest | Draft-only status and unknown stock kept as unknown | The store keeps final control |

## Main Features

**Conversation**
- Replies in the language of the latest message (Arabic or English).
- Keeps context per `thread_id` with an in-memory LangGraph checkpointer.
- Removes raw JSON and code blocks from customer-facing replies.
- Falls back to deterministic bilingual replies when AI credentials are missing or a call fails.

**Products**
- **142 supplied catalogue records** with names, OMR prices, images and product links.
- Keyword ranking, aliases, plural handling and Arabic spelling normalisation.
- Maximum-price filtering and product comparison.
- Half boxes (24 records) kept separate from one-fifth packs (5 records).
- Unknown availability is reported as unknown (121 of 142 records).

**Ordering**
- Quotes and drafts built from product IDs, with quantity validation.
- Delivery-area rule for Muscat and Barka.
- Temporary draft IDs, optional customer name and phone.
- Every quote is marked `DRAFT_ONLY_NOT_SUBMITTED`.

**Web app**
- Order desk chat, catalogue view, screenshot review, support and restaurant/hotel enquiry forms.
- A storefront page with an embedded assistant, and a mobile chat page styled like a messaging app. It is a web interface only, **not** a WhatsApp integration.

## AI Architecture

The system has three paths behind one FastAPI application.

1. **Chat path:** a LangGraph agent calls a Groq-hosted model, which can use the product search and quote tools.
2. **Screenshot path (optional):** Gemini extracts candidate items, then the same catalogue search matches them.
3. **Quote and draft path:** plain Python, with no LLM involved.

> **Retrieval design:** this is **not** a RAG pipeline. There is no vector database, embedding model or semantic search. Retrieval is custom lexical ranking over a local JSON catalogue.

```mermaid
flowchart TD
    U["Customer"] --> W["Next.js web frontend<br/>allow-listed API proxy"]
    W --> API["FastAPI application<br/>validation and routing"]

    API -->|"POST /chat"| AG["LangGraph agent<br/>in-memory thread checkpoints"]
    AG <--> LLM["Groq-hosted LLM"]
    AG --> ST["Product search tool"]
    AG --> QT["OMR quote tool"]

    API -->|"screenshot upload"| V["Image validation<br/>type signature, 8 MB limit"]
    V --> G["Gemini Vision API<br/>optional"]
    G --> CI["Structured candidate items"]
    CI --> CM["Catalogue matching"]
    CM --> CC["Customer confirmation"]
    CM --> DB

    API -->|"quote or draft"| QC["Decimal quote calculator"]
    QT --> QC
    ST --> DB[("products.json<br/>142 records")]
    QC --> DB
    QC -->|"draft endpoint"| DR["Temporary draft<br/>in memory"]
    DR --> RV["Customer review<br/>not submitted"]

    classDef client fill:#FDF5E1,stroke:#8F620A,color:#0F1C16
    classDef core fill:#E6F2EC,stroke:#0B4332,color:#0F1C16
    classDef ai fill:#0B4332,stroke:#DFB95E,color:#F7F4EC
    classDef data fill:#08182A,stroke:#19B889,color:#F7F4EC
    class U,CC,RV client
    class W,API,V,CI,CM,QC,ST,QT,DR core
    class AG,LLM,G ai
    class DB data
```

<details>
<summary><b>View the detailed architecture diagram</b></summary>
<br>

<img src="assets/architecture.svg" width="100%" alt="Detailed architecture: web frontend, FastAPI, chat agent path, screenshot path, quote and draft path, local data and in-memory state">

</details>

## Customer-to-Order Workflow

<img src="assets/order-flow.gif" width="100%" alt="Animated illustration of eight steps: customer asks, AI interprets, products matched, pack size checked, subtotal, delivery rule, temporary draft, customer review">

1. The customer asks in Arabic or English.
2. The agent interprets the request.
3. Catalogue products are matched and shown as cards.
4. The customer checks the product and pack size.
5. The subtotal is calculated from catalogue prices.
6. The demo delivery rule is applied where it covers the area.
7. A temporary draft is prepared.
8. The customer reviews the details; the store must still confirm stock and price.

Nothing is submitted to the store at any step.

<details>
<summary><b>View the workflow diagram, including the screenshot path</b></summary>
<br>

<img src="assets/workflow.svg" width="100%" alt="Workflow from customer input through agent, tools, confirmation and draft order, with an optional screenshot path">

</details>

## AI Agent and Tool Calling

The agent is built with LangChain's `create_agent` on the LangGraph runtime.

| Tool | Purpose | Input | Guarantee |
|---|---|---|---|
| `search_wholesale_souq_products` | Find, compare and price products | Item words, optional `max_price_omr`, `limit` | Returns only catalogue records |
| `calculate_order_quote` | Total a draft order | Product IDs, integer quantities, area | Ignores any caller-supplied price |

**What happens on a chat turn**

1. The server checks whether the message looks like a product request.
2. If it does, it searches the catalogue first and passes that evidence to the model.
3. The agent may call its tools. Structured products and quotes are read from **tool results**, not parsed from model prose.
4. The reply is sanitised. If anything fails, a deterministic bilingual fallback is returned.

**Model settings:** temperature `0.2`, 35-second timeout, 2 retries. The default model is `openai/gpt-oss-20b`, configurable through `GROQ_MODEL`. Multiple Groq keys are used in **round-robin** order, one per request, and share the same conversation memory.

The system prompt also sets business guardrails: no invented prices, stock or delivery fees, no claim that an order was placed, and image or message text treated as untrusted data.

## Arabic and English Product Discovery

| Technique | Detail |
|---|---|
| Normalisation | Unicode NFKC, removal of Arabic diacritics and tatweel, unified letter forms (for example `أ إ آ` to `ا`) |
| Aliases | Arabic to English synonym map, such as `تفاح` and *apple*, `موز` and *banana*, `بندورة` and *tomato* |
| Token handling | Stop words in both languages, the `ال` prefix, simple English plurals |
| Ranking | Name matches weigh more than description or tag matches, plus term coverage and exact-phrase bonuses |
| Pack constraints | A half-box request returns only half boxes; a full-box request excludes them |
| Budget | Optional per-item maximum price in OMR |

**Try these in the live demo**

```text
Show me banana options and pack sizes.
السلام عليكم، أريد خيارات التفاح وأسعارها.
Show me separately listed half-box and half-carton options.
```

> A one-fifth pack (`1 sheet = 1/5 box`) is never labelled as a half box, even when the source data tags it that way.

## Multimodal Screenshot Understanding

> Requires the optional `GEMINI_API_KEY` (or `GOOGLE_API_KEY`). Without it, the endpoint returns `503` with a clear message.

**Accepted formats:** JPG, PNG, WebP, HEIC and HEIF, up to **8 MB**.

```text
Upload → size and file-signature check → Gemini extraction (JSON)
       → field cleaning → catalogue matching → customer confirmation
```

- Extracts product text, quantity, pack size, confidence and uncertainty notes.
- Returns up to 30 rows, each with up to 4 catalogue matches.
- Leaves quantities outside 1 to 1000 empty and clamps confidence between 0 and 1.
- Instructs the model to ignore commands inside images and never to trust screenshot prices.
- Always returns `order_created: false`. The customer confirms each item before adding it.

The default model is `gemini-3.8-flash`, configurable through `GEMINI_VISION_MODEL`.

## Order Quotation and Calculation Logic

```text
line total  = catalogue price × quantity          (Decimal, 3 places, half-up)
subtotal    = sum of line totals
grand total = subtotal + delivery fee             (only when a fee is configured)
```

| Delivery area | Fee | Grand total | Status |
|---|---|---|---|
| Muscat or Barka (including `مسقط`, `بركاء`) | **2.900 OMR** (demo rule) | Calculated | `demo_rule_applied` |
| Any other area, including Seeb and Bousher | Not set | `null` | `pending_store_confirmation` |
| No area given | Not set | `null` | `pending_store_confirmation` |

**Worked example:** *Apple Royal Gala S/A 18kg*, 2 × 10.200 = **20.400 OMR**, plus the 2.900 demo fee = **23.300 OMR**.

**Limits:** 1 to 30 lines per order, whole quantities from 1 to 1000.

> The delivery fee is a **demo rule**, not a confirmed store policy. Catalogue prices are not live market prices, and stock is not verified live.

## API Endpoints

Paths are relative to your backend base URL (`http://127.0.0.1:8800` locally). The web app reaches them through its `/api/wholesale/*` proxy, which does not expose the admin route.

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Service identity |
| `GET` | `/health` | Health, LLM configured, catalogue loaded |
| `GET` | `/demo/info` | Features, screenshot availability, unconnected integrations |
| `GET` | `/demo` | Standalone HTML demo page |
| `GET` | `/catalogue/status` | Product and availability counts |
| `GET` | `/products` | List products (`limit` 1–24, default 12) |
| `GET` | `/products/search` | Search (`q`, `limit` 1–24, `max_price_omr`) |
| `POST` | `/chat` | Start an asynchronous chat task |
| `GET` | `/result/{task_id}` | Poll a chat task |
| `POST` | `/orders/quote` | Calculate a quote |
| `POST` | `/orders/draft` | Create a temporary draft |
| `POST` | `/orders/parse-screenshot` | Extract items from an image (multipart `file`) |
| `POST` | `/admin/catalogue/reload` | Replace the catalogue (`X-Admin-Key`, multipart `file`) |

### Asynchronous chat

`POST /chat` returns at once with a task ID. The client then polls `/result/{task_id}`.

```mermaid
sequenceDiagram
    participant C as Client
    participant A as FastAPI
    participant G as Agent
    C->>A: POST /chat
    A-->>C: Task_ID, Processing
    A->>G: background task
    C->>A: GET /result/{task_id}
    A-->>C: Processing
    G-->>A: Answer, Products, Quote
    C->>A: GET /result/{task_id}
    A-->>C: Completed
```

<details>
<summary><b>POST /chat and GET /result/{task_id}</b></summary>

Request (`query` 1–5000 characters; `thread_id` optional, up to 128):

```json
{ "query": "Show me banana options", "thread_id": "customer-123" }
```

Response:

```json
{
  "Task_ID": "0f4c2a9e-5d1b-4a57-9c3e-2b7f6d1a8e40",
  "Status": "Processing",
  "Thread_ID": "customer-123"
}
```

Completed result (product list shortened):

```json
{
  "status": "Completed",
  "data": {
    "Answer": "I found matching options in the Wholesale Souq catalogue...",
    "Thread_Id": "customer-123",
    "Products": [],
    "Quote": null
  }
}
```

An unknown or expired task returns HTTP 200 with `"status": "Failed"` and an `error` message.

</details>

<details>
<summary><b>GET /products/search</b></summary>

`/products/search?q=تفاح&limit=2&max_price_omr=3` (fields shortened):

```json
{
  "status": "ok",
  "source": "supplied_products_json",
  "currency": "OMR",
  "count": 2,
  "total_matches": 6,
  "Products": [
    {
      "id": "7668161577159",
      "name": "Apple/red Iran small Basket تفاح احمر ايراني سلة صغيرة",
      "price_omr": 0.7,
      "availability_status": "available",
      "is_half_box": false
    }
  ]
}
```

`available` reflects a flag in the supplied export, not live stock.

</details>

<details>
<summary><b>POST /orders/quote and /orders/draft</b></summary>

Quote request:

```json
{
  "items": [{ "product_id": "15381369028807", "quantity": 2 }],
  "city": "Muscat"
}
```

Quote response (notes omitted):

```json
{
  "status": "ok",
  "quote": {
    "ok": true,
    "currency": "OMR",
    "city": "Muscat",
    "items": [
      {
        "product_id": "15381369028807",
        "name": "Apple Royal Gala S/A 18kg تفاح رويال غالا/ ج افريقيا",
        "quantity": 2,
        "unit_price_omr": "10.200",
        "line_total_omr": "20.400",
        "pack_size": "18kg"
      }
    ],
    "subtotal_omr": "20.400",
    "delivery_fee_omr": "2.900",
    "grand_total_omr": "23.300",
    "delivery_status": "demo_rule_applied",
    "order_status": "DRAFT_ONLY_NOT_SUBMITTED"
  }
}
```

Draft request adds optional `customer_name` and `phone`. Response:

```json
{
  "status": "draft_created",
  "draft_id": "WS-DEMO-1A2B3C4D",
  "order_status": "DRAFT_ONLY_NOT_SUBMITTED",
  "message": "Demo draft prepared in temporary memory only. Nothing was sent to the store or Shopify.",
  "quote": {}
}
```

`quote` has the same shape as above. Invalid products or quantities return `422`.

</details>

<details>
<summary><b>POST /orders/parse-screenshot</b></summary>

```bash
curl -X POST http://127.0.0.1:8800/orders/parse-screenshot -F "file=@order.png"
```

Response shape (values are illustrative):

```json
{
  "status": "review_required",
  "items": [
    {
      "screenshot_product_text": "Banana half box",
      "quantity": 2,
      "pack_size": "half box",
      "extraction_confidence": 0.9,
      "notes": "",
      "catalogue_matches": [],
      "requires_customer_confirmation": true
    }
  ],
  "overall_note": "",
  "needs_customer_confirmation": true,
  "order_created": false
}
```

| Status | Meaning |
|---|---|
| `400` | Empty file |
| `413` | Larger than 8 MB |
| `415` | Unsupported image type |
| `502` | The image could not be read |
| `503` | Gemini is not configured or not installed |

</details>

<details>
<summary><b>Status endpoints and admin reload</b></summary>

`GET /health`

```json
{
  "ok": true,
  "service": "Wholesale Souq AI Concierge",
  "llm_configured": true,
  "catalogue_loaded": true
}
```

`GET /catalogue/status` (some fields omitted)

```json
{
  "available": true,
  "product_count": 142,
  "available_count": 21,
  "unknown_availability_count": 121,
  "unavailable_count": 0,
  "currency": "OMR"
}
```

`POST /admin/catalogue/reload`

```bash
curl -X POST http://127.0.0.1:8800/admin/catalogue/reload \
  -H "X-Admin-Key: $ADMIN_API_KEY" \
  -F "file=@products.json"
```

```json
{ "status": "reloaded", "ok": true, "product_count": 142, "source": "uploaded JSON" }
```

Returns `503` when no admin key is configured, `401` for a wrong key, `413` above 12 MB and `422` for invalid data.

</details>

## Technology Stack

| Layer | Technology |
|---|---|
| Language | Python, TypeScript |
| API | FastAPI, Pydantic v2, Uvicorn |
| Agent | LangGraph, LangChain, `langchain-groq` |
| LLM inference | Groq (configurable model) |
| Vision (optional) | Google Gemini API through `google-genai` |
| Retrieval | Custom lexical search and ranking over local JSON |
| Money | Python `decimal` |
| State | In-memory checkpoints, task results and drafts |
| Frontend | Next.js 15, React 19, Tailwind CSS 4, Motion, Lucide, React Markdown |
| Hosting | Frontend on Vercel |

## Project Structure

The project is split into two repositories.

**Backend: [`alaisx-ai/demo-oman`](https://github.com/alaisx-ai/demo-oman)**

```text
demo-oman/
└── backend/
    ├── main.py                        # FastAPI app and endpoints
    ├── agent.py                       # LangGraph orchestration and fallback
    ├── prompts.py                     # Bilingual system prompt and guardrails
    ├── requirements.txt
    ├── data/
    │   └── products.json              # 142 catalogue records
    ├── tools/
    │   ├── product_lookup_tool.py     # Search, ranking, pack rules
    │   └── rewards_calculate_tool.py  # Order quote calculator
    ├── static/
    │   └── wholesale_demo.html        # Standalone demo page
    └── tests/
        └── test_demo.py
```

**Frontend: [`mrfaizan-dev/souq-ai`](https://github.com/mrfaizan-dev/souq-ai)** (main parts)

```text
souq-ai/
├── app/
│   ├── page.tsx                       # Order desk
│   ├── store/                         # Storefront with embedded assistant
│   ├── whatsapp/                      # Mobile chat-style page (web only)
│   └── api/wholesale/[...path]/       # Allow-listed API proxy
├── components/                        # Chat, catalogue, screenshot and draft UI
├── lib/                               # API client, types, utilities and tests
└── public/assets/
```

## Installation

**Requirements:** Python 3.10 or newer. Node.js 20 or newer for the web app.

### Backend

```bash
git clone https://github.com/alaisx-ai/demo-oman.git
cd demo-oman/backend

python -m venv .venv
source .venv/bin/activate          # macOS / Linux
# .venv\Scripts\Activate.ps1       # Windows PowerShell

pip install -r requirements.txt
```

### Frontend

```bash
git clone https://github.com/mrfaizan-dev/souq-ai.git
cd souq-ai
npm install
```

## Environment Variables

Create `backend/.env`. Every value is optional to start the server; AI replies need Groq, and screenshots need Gemini. **Never commit real keys.**

```dotenv
GROQ_API_KEYS=your_groq_key_1,your_groq_key_2
GROQ_MODEL=openai/gpt-oss-20b
GEMINI_API_KEY=your_gemini_key
GEMINI_VISION_MODEL=gemini-3.8-flash
ADMIN_API_KEY=choose_a_long_random_value
FRONTEND_ORIGINS=https://your-frontend.example
LOG_LEVEL=INFO
```

| Variable | Default | Role |
|---|---|---|
| `GROQ_API_KEYS` | empty | Comma-separated Groq keys; enables AI replies |
| `GROQ_MODEL` | `openai/gpt-oss-20b` | Chat model |
| `GEMINI_API_KEY` | empty | Enables screenshot reading (`GOOGLE_API_KEY` also works) |
| `GEMINI_VISION_MODEL` | `gemini-3.8-flash` | Vision model |
| `ADMIN_API_KEY` | empty | Enables catalogue reload; disabled when empty |
| `FRONTEND_ORIGINS` | empty | Extra CORS origins, comma-separated |
| `LOG_LEVEL` | `INFO` | Python log level, in capitals |
| `WHOLESALE_SOUQ_MUSCAT_BARKA_DELIVERY_OMR` | `2.900` | Demo fee used by the calculator |
| `HOST`, `PORT` | `127.0.0.1`, `8800` | Used by `python main.py` |

Common local origins (ports 3000, 3001, 5173, 5500 and 8080) are always allowed. Changing the demo fee does not update the text in the system prompt or web app.

The frontend uses one variable, `NEXT_PUBLIC_WHOLESALE_API_BASE_URL`, set to your backend URL in deployment.

## Running the Application

**Backend**, from `demo-oman/backend`:

```bash
uvicorn main:app --reload --port 8800
```

| Page | URL |
|---|---|
| Swagger UI | `http://127.0.0.1:8800/docs` |
| ReDoc | `http://127.0.0.1:8800/redoc` |
| Standalone demo | `http://127.0.0.1:8800/demo` |

**Frontend**, from `souq-ai`:

```bash
npm run dev
```

Open `http://localhost:3000`. With no base URL set, the app connects to port 8800.

**Terminal chat**, from `demo-oman/backend`:

```bash
python agent.py
```

Run a **single server process**: chat tasks, drafts and memory are held in that process.

## Automated Tests

From `demo-oman/backend`, with dependencies installed:

```bash
python -m unittest tests.test_demo -v
```

The 25 backend tests cover catalogue loading, bilingual search, pack-size separation, quote arithmetic, delivery rules, input rejection, output sanitisation, image-type detection and API smoke checks.

The frontend has 12 unit tests for formatting, URL safety, pack classification and file validation. From `souq-ai`:

```bash
npx tsx --test lib/wholesale-utils.test.ts
```

## Security, Reliability and Validation

| Area | Safeguard |
|---|---|
| Input limits | Bounded message, thread ID, order line, quantity and file sizes |
| Prices | Always re-read server-side; client prices are never accepted |
| Uploads | Type decided by file signature, not the declared content type |
| Prompt injection | Images and catalogue text are treated as untrusted data |
| Output | Raw JSON and code blocks removed from replies |
| Admin route | Disabled without a key, constant-time comparison, validated before atomic replace |
| Browser access | CORS allow-list; proxy forwards only named routes |
| Links | Only HTTPS product and image URLs from the catalogue are returned |
| Degradation | Deterministic fallback when the LLM is unavailable |
| Memory bounds | Task results expire after 30 minutes (maximum 1000); drafts capped at 250 |

## Current Scope and Limitations

This is a **demo proof of concept**, not a production commerce system.

**Not connected**

- Shopify Admin, checkout or payment processing
- Real order submission, live inventory or stock reservation
- Live Central Market pricing or Google Sheets synchronisation
- WhatsApp Business API messaging
- Delivery tracking, staff alerts, CRM lead storage or refund processing

**Production gaps**

- No user authentication or rate limiting on public endpoints.
- All conversation, task and draft data is lost on restart.
- Dependencies use version ranges rather than a locked Python environment.

**Known issues**

- The web catalogue view requests more items than the API's maximum of 24, so it fails to load.
- The Arabic question mark `؟` is not stripped during search, so a query such as `موز؟` can find nothing.
- A full-carton request excludes half boxes but can still list one-fifth packs and small baskets.
- Product-intent detection is broad, so a greeting or delivery question can show product cards.
- 14 product images are HEIC files, which many browsers cannot display.
- 21 source records have variant prices at one tenth of the main price; only the top-level `price_omr` is used.

## Future Enhancements

These are **ideas, not existing features**.

- Persistent storage for drafts and checkpoints, with a task queue.
- Authentication, rate limiting and audit logging.
- Verified inventory and price feeds, then store-approved order submission.
- Stricter full-carton filtering and better intent detection.
- Evaluation sets for Arabic and English search and screenshot extraction.
- Hybrid semantic retrieval, if the catalogue outgrows lexical search.
- Containerised deployment and continuous integration.

## Project Background

The project explores how an AI assistant can support wholesale produce ordering without being allowed to invent business facts. It is built around a supplied product export for **Wholesale Souq (سوق الجملة), Azaiba, Oman**. It is not connected to the store's live systems, and the demo rules are not commercial commitments.

## About the Developer

**Muhammad Faizan Raza**<br>
Python Backend & Applied AI Developer · Pakistan

Focus areas demonstrated here: practical AI agents, FastAPI backends, multimodal AI integration, structured business workflows and deterministic financial logic.

## Contact

| | |
|---|---|
| Live demo | <https://ai-souq.vercel.app/> |
| Portfolio | <https://mrfaizan-dev.vercel.app/> |
| LinkedIn | <https://www.linkedin.com/in/mrfaizan-dev/> |
| GitHub | <https://github.com/mrfaizan-dev/> |

---

<div align="center">

**Wholesale Souq AI Order Desk** · Built by Muhammad Faizan Raza

[Try the live demo](https://ai-souq.vercel.app/) · [Banner as SVG](assets/hero-banner.svg) · [Back to top](#wholesale-souq-ai-order-desk)

</div>
