# Architecture — Financial Metrics Dashboard

**Last Updated:** 2026-12-04  
**Purpose:** Technical foundation and deployment specs  
**Verification:** All versions/ports from actual config files

---

## 1. Stack Overview

### Frontend Stack
📍 **Package versions:** [`frontend/package.json`](../frontend/package.json)

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| **Framework** | React | 19.2.4 | UI rendering |
| **Language** | TypeScript | ~6.0.2 | Type safety |
| **Build Tool** | Vite | 8.0.4 | Dev server + bundler |
| **CSS Framework** | Tailwind CSS | 4.2.2 | Utility styling (no config file) |
| **Charts** | Recharts | 3.8.1 | Data visualization |
| **Testing** | Vitest | 4.1.4 | Unit tests for utilities |
| **Linting** | ESLint | 9.39.4 | Code quality |

**All dependencies installed via `npm install`**

---

### Backend Stack
📍 **Package versions:** [`backend/requirements.txt`](../backend/requirements.txt)

```
fastapi          # Web framework (latest)
uvicorn[standard]# ASGI server
debugpy          # Python remote debugger
pytest           # Test framework
pytest-cov       # Coverage reporting
httpx            # HTTP client for tests
```

**All installed via `pip install -r requirements.txt`**

---

## 2. Service Architecture

### Docker Services
📍 **Orchestration:** [`docker-compose.yml`](../docker-compose.yml)

| Service | Base Image | Port (Host:Container) | Purpose |
|---------|-----------|----------------------|---------|
| **frontend** | `node:24-alpine` | 5173:5173 | Vite dev server |
| **backend** | `python:3.13-slim` | 8000:8000 | FastAPI server |
| **backend** | (same) | 5678:5678 | Python debugpy listener |

**Networking:**
- Both services on `default` Docker network (auto-created)
- Backend accessible by hostname `backend` from frontend container
- Frontend accessible by `localhost` or `0.0.0.0`

---

### Port Mapping

| Port | Service | Protocol | Purpose |
|------|---------|----------|---------|
| **5173** | Frontend | HTTP | Vite dev server + proxy |
| **8000** | Backend | HTTP | FastAPI REST API + Swagger UI |
| **5678** | Backend | TCP | Python debugpy (debugging only) |

📍 **Health endpoints:**
- Backend: `GET http://localhost:8000/health` → `{"status": "ok"}`
- Frontend: Dev server responds on 5173

---

## 3. Frontend Architecture

### Vite Configuration
📍 **Config file:** [`frontend/vite.config.ts`](../frontend/vite.config.ts)

**Key settings:**
```typescript
export default defineConfig({
  plugins: [react(), tailwindPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://backend:8000",    // Docker hostname (critical)
        changeOrigin: true,
      },
    },
  },
});
```

**Proxy behavior:**
- All requests starting with `/api/` are forwarded to `http://backend:8000`
- Rewriting: `/api/metrics` → `http://backend:8000/api/metrics`
- **Why:** Avoids CORS issues in development (same-origin proxy)
- **Docker requirement:** Hostname `backend` only resolves within Docker network

---

### TypeScript Configuration
📍 **Main config:** [`frontend/tsconfig.app.json`](../frontend/tsconfig.app.json)

**Path alias:**
```json
"paths": {
  "@/*": ["./src/*"]
}
```

**Usage in code:**
- ✅ `import { KPICard } from "@/components/dashboard/kpi-card"`
- ❌ `import { KPICard } from "../../../components/dashboard/kpi-card"`

📍 **Applied in:** [`frontend/src/App.tsx:2-10`](../frontend/src/App.tsx)

---

### Tailwind CSS v4 Configuration
📍 **CSS file:** [`frontend/src/index.css`](../frontend/src/index.css)

**Key difference from v3:**
- ✅ **NO** `tailwind.config.js` file (not needed in v4)
- ✅ **Config inline** via `@theme inline` directive
- ✅ **Design tokens** as CSS custom properties (oklch color space)

**Example tokens:**
```css
:root {
  --background: oklch(0.97 0.005 240);
  --chart-income: oklch(0.55 0.2 255);    // Green
  --chart-outcome: oklch(0.65 0.18 30);   // Orange
  --chart-profit: oklch(0.6 0.16 160);    // Teal
}
```

**Used in components:**
```tsx
<div className="bg-[var(--income-badge)]">
```

📍 **Components using tokens:** [`frontend/src/components/dashboard/kpi-card.tsx:16-31`](../frontend/src/components/dashboard/kpi-card.tsx)

---

## 4. Backend Architecture

### FastAPI Application
📍 **Entry point:** [`backend/app/main.py`](../backend/app/main.py)

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import router

app = FastAPI(title="Financial Metrics API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
```

**Configuration:**
- ✅ **Title:** "Financial Metrics API"
- ✅ **CORS:** Open to all origins (development setup, not production-safe)
- ✅ **Router mount:** No global prefix (routes define `/api/...` individually)

---

### Routes & Endpoints
📍 **All routes in:** [`backend/app/routes.py`](../backend/app/routes.py)

**Structure:**
```python
@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

@router.get("/api/metrics", response_model=list[FinancialMovement])
def get_metrics(...) -> list[FinancialMovement]:
    movements = generate_mock_movements(seed=42)
    ...
```

**All 9 endpoints start with `@router.get()`, no POST/PUT/DELETE**

---

### Data Models (Pydantic)
📍 **All in:** [`backend/app/routes.py:22-65`](../backend/app/routes.py)

```python
class FinancialMovement(BaseModel):
    create_date: date
    amount: float
    operation_type: OperationType
    category: Category
    business_type: BusinessType

class MetricsFacets(BaseModel):
    operation_types: list[OperationType]
    business_types: list[BusinessType]
    categories: list[Category]
    min_date: date
    max_date: date

class MetricsSummaryItem(BaseModel):
    period: str
    income: float
    outcome: float
    net: float

class TopCategoryItem(BaseModel):
    category: Category
    operation_type: OperationType
    total_amount: float

class MetricsComparison(BaseModel):
    current_period: float
    previous_period: float
    delta_abs: float
    delta_pct: float | None

class MetricsAlert(BaseModel):
    period: str
    outcome_total: float
    baseline_average: float
    increase_ratio: float
```

**7 Pydantic models total**

---

## 5. Data Flow

### Request-Response Cycle

```
1. Frontend (React App)
   ↓
2. fetch("/api/metrics")
   ↓
3. Vite proxy intercepts → forwards to http://backend:8000
   ↓
4. Backend FastAPI
   - Route: @router.get("/api/metrics")
   - Generate mock movements (seed=42)
   - Filter (optional: by date, category, operation_type)
   - Sort chronologically
   - Return JSON (FastAPI serializes date → ISO string)
   ↓
5. Frontend receives
   [
     {
       "create_date": "2024-01-15",
       "amount": 1500.00,
       "operation_type": "income",
       "category": "sales",
       "business_type": "B2B"
     },
     ...
   ]
   ↓
6. Frontend computes
   - computeKPIs() → { totalIncome, totalOutcome, profit, profitPercent }
   - computeMonthlyData() → [ { month, income, outcome, profitPercent }, ... ]
   ↓
7. Render components
   - KPIRow displays KPI cards
   - IncomeOutcomeChart displays monthly bars
   - ProfitPercentChart displays monthly line
```

---

## 6. Type Contracts

### Backend → Frontend Type Mismatch (Handled)
📍 **Backend:** [`backend/app/routes.py:23`](../backend/app/routes.py)
```python
create_date: date  # Python date object
```

📍 **Frontend:** [`frontend/src/lib/financial-types.ts:7`](../frontend/src/lib/financial-types.ts)
```typescript
create_date: string // ISO date
```

**How it works:**
1. Backend generates `date(2024, 1, 15)`
2. FastAPI JSON encoder converts → `"2024-01-15"` (ISO format)
3. Frontend receives string, uses directly (no manual parsing needed)
4. ✅ Works seamlessly (auto-handled by FastAPI serialization)

---

## 7. Deployment Architecture

### Docker Compose Workflow
```bash
docker compose up --build -d
```

**Steps:**
1. Build frontend image (node:24-alpine + npm install)
2. Build backend image (python:3.13-slim + pip install)
3. Start frontend service (port 5173)
4. Start backend service (port 8000, 5678)
5. Create Docker network connecting both

**Verification:**
```bash
curl http://localhost:8000/health
# {"status": "ok"}

curl http://localhost:5173
# (Vite dev server responds with HTML)
```

---

## 8. Environment Variables

### Frontend
📍 **Environment:** [`frontend/.env.example`](../frontend/.env.example)
```
VITE_API_BASE_URL=
```

**Behavior:**
- If set: Use custom API base (e.g., `https://api.example.com`)
- If empty (default): Use Vite proxy (empty string means relative URLs)
- In Codespaces: Keep empty, proxy handles routing

---

### Backend
❌ **No `.env` file** (hardcoded configuration)
- Seed always `42` (deterministic)
- CORS always open
- Debug port always `5678`

---

## 9. File Organization

```
frontend/
├── public/                    # Static assets
├── src/
│   ├── components/
│   │   ├── dashboard/        # Feature components
│   │   │   ├── dashboard-header.tsx
│   │   │   ├── kpi-card.tsx
│   │   │   ├── kpi-row.tsx
│   │   │   ├── income-outcome-chart.tsx
│   │   │   └── profit-percent-chart.tsx
│   │   └── ui/              # Reusable primitives
│   │       ├── card.tsx
│   │       └── skeleton.tsx
│   ├── lib/                 # Utilities & types
│   │   ├── financial-types.ts       # Interfaces (backend contracts)
│   │   ├── financial-utils.ts       # KPI computation
│   │   ├── financial-utils.test.ts  # Unit tests
│   │   └── mock-data.ts             # Unused mock (for reference)
│   ├── App.tsx              # Main component
│   ├── main.tsx             # Entry point
│   └── index.css            # Tailwind v4 + design tokens
├── package.json
├── tsconfig.app.json        # Path alias @/*
├── vite.config.ts           # Proxy + alias config
└── Dockerfile

backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app + CORS
│   └── routes.py            # All endpoints + models + logic
├── tests/
│   ├── conftest.py          # Pytest setup
│   └── test_routes.py       # 16 unit tests
├── requirements.txt         # Dependencies
├── Dockerfile
└── .env.example             # (If needed in future)
```

---

**Status:** Architecture verified against actual code  
**Last Updated:** 2026-12-04  
**Next Review:** When dependencies upgrade or new services added
