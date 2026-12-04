# Technical Decisions — Financial Metrics Dashboard

**Last Updated:** 2026-12-04  
**Purpose:** Document architectural choices, conventions, and trade-offs  
**Verification:** Decisions backed by code examples and rationale

---

## 1. KPI Computation: Client-Side Only

### Decision
📍 **Location:** Implemented in [`frontend/src/lib/financial-utils.ts:20-73`](../frontend/src/lib/financial-utils.ts)

**Choice:** Compute KPIs (income total, outcome total, profit, profit %) on the **frontend**, never on the backend.

```typescript
export function computeKPIs(movements: FinancialMovement[]): KPIMetrics {
  const totalIncome = movements
    .filter(m => m.operation_type === 'income')
    .reduce((sum, m) => sum + m.amount, 0);
  
  const totalOutcome = movements
    .filter(m => m.operation_type === 'outcome')
    .reduce((sum, m) => sum + m.amount, 0);
  
  const profit = totalIncome - totalOutcome;
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;
  
  return { totalIncome, totalOutcome, profit, profitPercent };
}
```

---

### Rationale
1. **Backend already returns raw movements** — Why compute twice?
2. **Responsive UI** — Frontend computes instantly (no second API call)
3. **Educational simplicity** — Easier to understand data flow
4. **Reduced network** — Minimal payload (just movements)

---

### Trade-offs

✅ **Pros:**
- Fast (no extra API call)
- Simple (all logic in one place)
- Frontend can test independently

❌ **Cons:**
- Logic duplication risk (backend also computes in `/api/metrics/summary`)
- Inconsistency if backend logic changes
- No server-side caching
- Cannot aggregate across multiple users

---

### Impact on Future Development
- If multi-user data aggregation needed → move to backend
- If real-time streaming needed → move to backend
- If formula changes → must update BOTH backend & frontend

📍 **Backend also computes:** [`backend/app/routes.py:161-189`](../backend/app/routes.py) in `summarize_movements()`, but frontend doesn't consume `/api/metrics/summary` UI.

---

## 2. Hardcoded Seed=42 for Determinism

### Decision
📍 **Location:** All 9 endpoints in [`backend/app/routes.py`](../backend/app/routes.py)

**Choice:** Generate mock data with **hardcoded `seed=42`** (never parameterized).

```python
@router.get("/api/metrics")
def get_metrics(...) -> list[FinancialMovement]:
    movements = generate_mock_movements(seed=42)  # Always 42
    return ensure_chronological_order(filtered)
```

---

### Rationale
1. **Tests rely on determinism** — Must get same 360 items every run
2. **Reproducibility** — Developers see identical data locally
3. **Demo consistency** — Presentations show same numbers each time
4. **Debugging** — Can track specific movements by their order

📍 **Test relies on:** [`backend/tests/test_routes.py:197-227`](../backend/tests/test_routes.py) validates combined filters with seed=42

---

### Trade-offs

✅ **Pros:**
- Tests never flaky (no random failures)
- Consistent demos and screenshots
- Easy to identify regression

❌ **Cons:**
- Cannot show different data per user
- All endpoints return identical dataset
- No simulation of real variance
- Users see same demo data

---

### Impact on Future Development
- **If real database added:** Remove seed, connect to actual data
- **If multi-user added:** Cannot use deterministic seed (each user needs unique data)
- **If parameterized seed added:** Must update ALL 9 endpoints + ALL 16 tests

---

## 3. Tailwind v4 with Inline Design Tokens (No Config File)

### Decision
📍 **Location:** [`frontend/src/index.css`](../frontend/src/index.css)

**Choice:** Use **Tailwind v4** with **inline `@theme` directive** (no `tailwind.config.js`).

```css
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

:root {
  --background: oklch(0.97 0.005 240);
  --foreground: oklch(0.15 0.01 240);
  --chart-income: oklch(0.55 0.2 255);
  --chart-outcome: oklch(0.65 0.18 30);
  /* ... 20+ tokens ... */
}

@theme inline {
  --font-sans: 'Inter', ui-sans-serif, system-ui, sans-serif;
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  /* ... mapping custom props to Tailwind tokens ... */
}
```

---

### Rationale
1. **Tailwind v4 no longer requires config file** — Simpler, less boilerplate
2. **CSS custom properties** — Maintainable color palette (oklch color space)
3. **Dark mode support** — `@custom-variant dark` enables `.dark` class
4. **TypeScript integration** — No need to sync TypeScript enums with Tailwind config

---

### Trade-offs

✅ **Pros:**
- Less configuration overhead
- CSS custom properties are flexible
- oklch() is perceptually uniform (better color relationships)
- No need to restart Vite after CSS changes (in theory)

❌ **Cons:**
- CSS custom properties not type-checked (typos cause subtle bugs)
- oklch() not supported in older browsers (IE11, old Safari)
- Tailwind IntelliSense might not detect custom tokens
- Need to manually maintain `@theme inline` mappings

---

### Impact on Future Development
- **If adding new colors:** Update CSS vars + `@theme inline` mapping
- **If browser support needed:** Revert to oklch() fallbacks + hex/rgb
- **If type-safe colors needed:** Generate TypeScript from CSS tokens

📍 **Used in components:** [`frontend/src/components/dashboard/kpi-card.tsx:16-31`](../frontend/src/components/dashboard/kpi-card.tsx)

```tsx
<div className="rounded-lg border p-4" style={{backgroundColor: `var(--income-badge)`}}>
```

---

## 4. CORS Wide Open in Development

### Decision
📍 **Location:** [`backend/app/main.py:5-9`](../backend/app/main.py)

**Choice:** Allow **all origins** (`allow_origins=["*"]`) for development.

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],           # All origins allowed
    allow_credentials=True,
    allow_methods=["*"],           # All HTTP methods
    allow_headers=["*"],           # All headers
)
```

---

### Rationale
1. **Development convenience** — No CORS headaches during local dev
2. **External tool testing** — Can test API with curl, Postman, etc.
3. **Multi-environment dev** — Works in Docker, Codespaces, local machine
4. **Demo flexibility** — Can embed in any frontend without CORS errors

---

### Trade-offs

✅ **Pros:**
- No configuration friction
- Simple to test manually
- Flexible for demo/educational use

❌ **Cons:**
- 🔴 **SECURITY RISK** in production (open to XSS attacks)
- Leaks credentials to any website
- Not compliant with security best practices
- Browsers' CORS protection bypassed

---

### Impact on Future Development
- **Before production:** Restrict to specific origins
  ```python
  allow_origins=["https://example.com", "https://app.example.com"]
  ```
- **If auth added:** Remove `allow_credentials=True` for open endpoints
- **If microservices:** Restrict to internal service origins only

---

## 5. Dates as ISO Strings in Frontend

### Decision
📍 **Backend:** [`backend/app/routes.py:23`](../backend/app/routes.py) uses Python `date`  
📍 **Frontend:** [`frontend/src/lib/financial-types.ts:7`](../frontend/src/lib/financial-types.ts) expects `string`

**Choice:** Backend sends ISO date **strings** (`"2024-01-15"`), frontend never parses.

```typescript
export interface FinancialMovement {
  create_date: string // ISO date, never Date object
  amount: number
  operation_type: OperationType
  category: Category
  business_type: BusinessType
}
```

---

### Rationale
1. **JSON serialization** — Automatic (FastAPI converts `date` to ISO string)
2. **No timezone issues** — ISO format is timezone-agnostic
3. **String comparison works** — Chronological sorting is alphabetical on ISO strings
4. **Frontend simplicity** — No need to parse or format dates

---

### Trade-offs

✅ **Pros:**
- Zero friction (FastAPI handles conversion)
- Sortable as strings
- Works across time zones
- Simple types

❌ **Cons:**
- Cannot use Date methods directly (no .getTime(), .toLocaleString(), etc.)
- Must remember it's a string (not a Date object)
- Parsing needed if date arithmetic required
- TypeScript doesn't enforce it's a valid ISO date

---

### Impact on Future Development
- **If date math needed:** Parse to `new Date()`, compute, convert back
- **If timezone handling needed:** Add timezone info to ISO string
- **If frontend Date objects needed:** Create parser utility
  ```typescript
  const dateObj = new Date(isoString + 'T00:00:00Z');
  ```

---

## 6. No Component Tests (Only Utility Tests)

### Decision
📍 **Existing:** [`frontend/src/lib/financial-utils.test.ts`](../frontend/src/lib/financial-utils.test.ts) tests utilities  
📍 **Missing:** No `.test.tsx` files in [`frontend/src/components/`](../frontend/src/components/)

**Choice:** Test only **pure functions** (formatCurrency, computeKPIs), not **React components**.

---

### Rationale
1. **Low ROI for components** — Most just render passed props
2. **High maintenance** — Component tests break on refactors
3. **Limited liability** — Components have no complex logic
4. **Vitest setup overhead** — RTL setup complex for small team
5. **MVP mentality** — Focus on backend logic (routes tested thoroughly)

---

### Trade-offs

✅ **Pros:**
- Faster test suite (fewer tests to run)
- Less brittle (props changes don't break tests)
- Lower maintenance burden
- Easier for new devs (fewer test files)

❌ **Cons:**
- Cannot verify component renders correctly
- Cannot catch prop interface changes
- Cannot verify event handlers
- Cannot verify conditional rendering
- No regression protection for UI

---

### Impact on Future Development
- **If complex component logic added:** Add RTL tests
- **If accessibility needed:** Add accessibility tests (a11y)
- **If E2E coverage needed:** Add Playwright tests instead
- **If Storybook added:** Use as component documentation + ad-hoc testing

---

## 7. Backend Endpoints Not Consumed by Frontend

### Decision
📍 **9 endpoints exist:** [`backend/app/routes.py`](../backend/app/routes.py)  
📍 **1 consumed:** Only `/api/metrics` used by frontend  
📍 **8 unused:** facets, summary, top-categories, comparison, alerts, b2b, b2c, (1 more)

**Choice:** Build endpoints **speculatively**, build UI **only for active use cases**.

```python
# These exist but frontend doesn't call them:
@router.get("/api/metrics/facets")            # Filter dropdown data
@router.get("/api/metrics/summary")           # Aggregated by period
@router.get("/api/metrics/top-categories")    # Category leaderboard
@router.get("/api/metrics/comparison")        # Period-over-period
@router.get("/api/metrics/alerts")            # Anomaly detection
@router.get("/api/b2b-metrics")               # B2B segment filter
@router.get("/api/b2c-metrics")               # B2C segment filter
```

---

### Rationale
1. **Backend-first development** → Provide APIs; frontend chooses what to use
2. **Flexibility** → Can add UI later without backend changes
3. **Testing** → Full API validated; frontend adds value
4. **Education** → Demonstrates multiple aggregation patterns

---

### Trade-offs

✅ **Pros:**
- Backend complete and testable
- Frontend can add features later
- More API examples for learning

❌ **Cons:**
- Technical debt (unused code)
- Confusion for new devs ("why these endpoints?")
- Maintenance burden (must keep working)
- Risk of inconsistency (8 different aggregation approaches)

---

### Impact on Future Development
- **If UI needed:** Use existing endpoint (no backend change)
- **If endpoint breaks:** Must fix (tests rely on it)
- **If cleanup:** Remove unused endpoints + their tests together
- **If consolidation:** Merge similar endpoints to reduce surface area

---

## 8. Mock Data Unused (`mock-data.ts`)

### Decision
📍 **File:** [`frontend/src/lib/mock-data.ts`](../frontend/src/lib/mock-data.ts)  
**Choice:** Create local mock data **but never import it**. Always fetch from backend.

```typescript
// mock-data.ts exists but is never imported
// (checked: no grep results for "mock-data" in src/)
export const mockMovements: FinancialMovement[] = [
  { create_date: "2024-01-01", amount: 1000, ... },
  // ... 10 static items
];
```

---

### Rationale
1. **Backend provides data** → Don't need local fallback
2. **Demo consistency** → All users see same data (via seed=42)
3. **Avoid confusion** → Single source of truth (API)
4. **Network testing** → Frontend handles fetch failures appropriately

---

### Trade-offs

✅ **Pros:**
- Consistent data across deployments
- Tests network behavior
- Real user experience

❌ **Cons:**
- Cannot work offline
- Useless file (adds confusion)
- Takes disk space and versioning
- Developers might think it's being used

---

### Impact on Future Development
- **If offline mode needed:** Revive mock-data.ts with fallback logic
- **If Storybook added:** Move mock-data to Storybook fixtures
- **If cleanup:** Delete mock-data.ts entirely
- **If documentation:** Add comment explaining why it exists

---

## Summary: Decision Matrix

| Decision | Trade-off | Revisit When |
|----------|-----------|--------------|
| **Client KPI computation** | Speed vs. consistency | Need backend caching or multi-user |
| **Seed=42 hardcoded** | Determinism vs. variety | Add multi-user or real DB |
| **Tailwind v4 no config** | Simplicity vs. type safety | Need design system validation |
| **CORS wide open** | Dev convenience vs. security | Before production deploy |
| **Dates as ISO strings** | Simplicity vs. date methods | Need date arithmetic |
| **No component tests** | Speed vs. coverage | Add complex component logic |
| **8 unused endpoints** | Flexibility vs. tech debt | Decide: use or remove |
| **mock-data.ts unused** | Clarity vs. flexibility | Delete or revive for offline |

---

**Last Updated:** 2026-12-04  
**Review Frequency:** When refactoring or adding major features  
**Decision Authority:** Project lead + team consensus
