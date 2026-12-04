# Product Context — Financial Metrics Dashboard

**Last Updated:** 2026-12-04  
**Domain:** Personal/Business Financial Reporting  
**Verification:** All details from code inspection

---

## 1. Product Overview

### Name & Purpose
📍 **Project:** Financial Metrics Dashboard  
📍 **Code Reference:** [`AGENTS.md`](../AGENTS.md), [`README.md`](../README.md)

**Purpose:** Provide real-time visibility into annual financial movements (income vs. outcome), segmented by business type (B2B/B2C), operational category, and time period.

**Users:** Financial analysts, business owners, controllers  
**Use Case:** Monitor cash flows, identify trends, detect anomalies

---

## 2. Business Domain

### Core Entities

#### Financial Movement
📍 **Definition:** [`backend/app/routes.py:22-28`](../backend/app/routes.py)

```python
class FinancialMovement(BaseModel):
    create_date: date
    amount: float
    operation_type: OperationType          # "income" | "outcome"
    category: Category                     # 5 options (see below)
    business_type: BusinessType            # "B2B" | "B2C"
```

**Real-world mapping:**
- **create_date:** When the transaction occurred (ISO date)
- **amount:** Transaction value in currency (USD assumed)
- **operation_type:** Cash in (`income`) or cash out (`outcome`)
- **category:** Business function responsible
- **business_type:** Customer/vendor segment

---

### Operation Types
📍 **Implementation:** [`backend/app/routes.py:12`](../backend/app/routes.py)

```python
OperationType = Literal["income", "outcome"]
```

| Type | Meaning | Frontend Label |
|------|---------|----------------|
| `income` | Money received (sales, refunds) | 💰 Income |
| `outcome` | Money spent (suppliers, ops) | 💸 Outcome |

---

### Categories
📍 **Implementation:** [`backend/app/routes.py:13-14`](../backend/app/routes.py)

```python
Category = Literal["suppliers", "sales", "operational", "administrative", "others"]
```

| Category | Business Function | Used For |
|----------|------------------|----------|
| `suppliers` | COGS, vendor payments | Outcome |
| `sales` | Revenue from customers | Income (90% of incomes) |
| `operational` | Day-to-day operations | Both |
| `administrative` | Overhead, HR, finance | Outcome |
| `others` | Miscellaneous | Both (fallback) |

📍 **Validation:** [`backend/app/routes.py:17`](../backend/app/routes.py) — `OUTCOME_CATEGORIES` excludes `sales`

---

### Business Type (Segmentation)
📍 **Implementation:** [`backend/app/routes.py:15`](../backend/app/routes.py)

```python
BusinessType = Literal["B2B", "B2C"]
```

| Type | Meaning | Frontend |
|------|---------|----------|
| `B2B` | Business-to-Business (55% probability) | Separate endpoint `/api/b2b-metrics` |
| `B2C` | Business-to-Consumer (45% probability) | Separate endpoint `/api/b2c-metrics` |

---

## 3. Data Generation & Realism

### Mock Data Strategy
📍 **Source:** [`backend/app/routes.py:94-105`](../backend/app/routes.py)

```python
def generate_mock_movements(seed: int | None = None) -> list[FinancialMovement]:
    if seed is not None:
        random.seed(seed)
    # Generates 12 months × ~30 movements/month = ~360 items annually
```

**Characteristics:**
- **Deterministic:** `seed=42` always produces identical dataset
- **Full year:** 12 monthly iterations
- **Realistic distribution:**
  - Income probability: 45–70% (varies by month)
  - Income amount: $800–$12,000 USD
  - Outcome amount: $500–$9,000 USD
- **Category logic:**
  - Income: 90% sales, 10% others
  - Outcome: Random choice of `OUTCOME_CATEGORIES` (suppliers, operational, administrative, others)

📍 **Hardcoded in all endpoints:** [`backend/app/routes.py:255, 264, 277, 295, 311, 350, 370, 386`](../backend/app/routes.py) — `movements = generate_mock_movements(seed=42)`

---

## 4. Implemented Features

### Backend API Endpoints
📍 **All endpoints in:** [`backend/app/routes.py`](../backend/app/routes.py)

| Endpoint | Method | Purpose | Returns |
|----------|--------|---------|---------|
| `/health` | GET | Service health check | `{"status": "ok"}` |
| `/api/metrics` | GET | Raw movements (optionally filtered) | `List[FinancialMovement]` |
| `/api/metrics/facets` | GET | Available filters + date range | `MetricsFacets` |
| `/api/metrics/summary` | GET | Aggregated by period (day/week/month) | `List[MetricsSummaryItem]` |
| `/api/metrics/top-categories` | GET | Top spending categories (ranked) | `List[TopCategoryItem]` |
| `/api/metrics/comparison` | GET | Period-over-period delta | `MetricsComparison` |
| `/api/metrics/alerts` | GET | Anomaly detection (threshold-based) | `List[MetricsAlert]` |
| `/api/b2b-metrics` | GET | B2B segment only (filtered) | `List[FinancialMovement]` |
| `/api/b2c-metrics` | GET | B2C segment only (filtered) | `List[FinancialMovement]` |

**Total:** 9 endpoints

---

### Frontend UI Components
📍 **All in:** [`frontend/src/components/`](../frontend/src/components/)

| Component | File | Purpose | Data Source |
|-----------|------|---------|-------------|
| Dashboard | `dashboard/dashboard-header.tsx` | Title, period display | Static |
| KPI Cards | `dashboard/kpi-row.tsx`, `dashboard/kpi-card.tsx` | Show totalIncome, totalOutcome, profit, % | Computed from `/api/metrics` |
| Income vs Outcome Chart | `dashboard/income-outcome-chart.tsx` | Monthly trend (bar chart) | Computed from `/api/metrics` |
| Profit % Chart | `dashboard/profit-percent-chart.tsx` | Monthly profit margin (line chart) | Computed from `/api/metrics` |
| Skeleton Loading | `ui/skeleton.tsx` | Placeholder during fetch | Reusable |
| Card Container | `ui/card.tsx` | UI primitive (wrapper) | Reusable |

**Data Flow:**
```
App.tsx fetchFinancialData()
  ↓
GET /api/metrics → FinancialMovement[]
  ↓
computeKPIs() + computeMonthlyData()
  ↓
Render components (KPIRow, Charts)
```

📍 **Main App:** [`frontend/src/App.tsx:13-45`](../frontend/src/App.tsx)

---

### KPI Metrics Computed
📍 **Logic:** [`frontend/src/lib/financial-utils.ts:20-73`](../frontend/src/lib/financial-utils.ts)

```typescript
interface KPIMetrics {
  totalIncome: number       // Sum of all income movements
  totalOutcome: number      // Sum of all outcome movements
  profit: number            // totalIncome - totalOutcome
  profitPercent: number     // (profit / totalIncome) × 100
}
```

**Calculation:**
1. ✅ Receives `FinancialMovement[]` from backend
2. ✅ Filters by `operation_type` (income/outcome)
3. ✅ Sums amounts
4. ✅ Derives profit (net), profit % (margin)
5. ✅ Displays with formatting: USD (no decimals), % (1 decimal)

📍 **Formatting:** [`frontend/src/lib/financial-utils.ts:76-91`](../frontend/src/lib/financial-utils.ts)

---

### Monthly Data Computed
📍 **Logic:** [`frontend/src/lib/financial-utils.ts:94-124`](../frontend/src/lib/financial-utils.ts)

```typescript
interface MonthlyDataPoint {
  month: string        // "January", "February", etc.
  income: number       // Sum for month
  outcome: number      // Sum for month
  profitPercent: number // (income - outcome) / income × 100
}
```

**Returns 12 items (Jan–Dec), sorted chronologically**

---

## 5. Missing/Planned Features

### Not Yet Implemented in Frontend
❌ **Endpoints existing in backend, not consumed by frontend UI:**

| Endpoint | Reason Not Used |
|----------|-----------------|
| `/api/metrics/facets` | Filter dropdown UI not built |
| `/api/metrics/top-categories` | Category leaderboard UI not built |
| `/api/metrics/comparison` | Period comparison chart not built |
| `/api/metrics/alerts` | Anomaly notification UI not built |
| `/api/b2b-metrics`, `/api/b2c-metrics` | Segment toggle not built |

📍 **Mock data unused:** [`frontend/src/lib/mock-data.ts`](../frontend/src/lib/mock-data.ts) — Defined but never imported

---

## 6. Data Accuracy & Assumptions

### Real-time Status
- ✅ **Data refresh:** On page load (single fetch)
- ❌ **Real-time updates:** Not supported (no WebSocket, no polling)
- ❌ **Historical data:** Only current year (hardcoded)

### Currency & Units
📍 **Code reference:** [`frontend/src/lib/financial-utils.ts:76-80`](../frontend/src/lib/financial-utils.ts)

```typescript
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
  }).format(value);
}
```

- ✅ **Currency:** USD assumed (hardcoded)
- ✅ **Display format:** Locale-aware US English
- ✅ **Precision:** No decimal places (rounded)

---

## 7. Business Logic & KPI Rules

### Profit Calculation
```
Profit (net) = Total Income - Total Outcome
Profit % (margin) = (Net Profit / Total Income) × 100
```

📍 **Implementation:** [`frontend/src/lib/financial-utils.ts:30-39`](../frontend/src/lib/financial-utils.ts)

### Category Segregation
- **Income is 90% `sales`** → Expected channel for cash in
- **Outcome is mixed** → Suppliers, operational, administrative, others
- **B2B vs B2C** → Parallel datasets, not filtered by default

---

**Status:** Features accurately reflect deployed UI + implemented endpoints  
**Last Verified:** 2026-12-04 by code inspection  
**Next Review:** When new endpoints consumed or new components added
