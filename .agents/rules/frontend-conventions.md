---
title: "Frontend Conventions & Components"
description: "Rules for TypeScript types, component structure, design tokens, and testing. Maps to verification.md Fase 2 (Frontend Conventions)."
globs: ["frontend/src/**/*.ts", "frontend/src/**/*.tsx", "frontend/tsconfig*.json", "frontend/src/index.css", "frontend/vite.config.ts", "frontend/eslint.config.js"]
alwaysApply: true
---

# Frontend Conventions & Components

## 1. TypeScript Type Contracts

**Reference:** [`frontend/src/lib/financial-types.ts`](frontend/src/lib/financial-types.ts) + [`verification.md` Fase 2, Section 1.2](verification.md#12-modelos-de-datos-y-contrato-api)

### Types Mirror Backend Literals
Frontend types must match backend Literal definitions:

```typescript
// MUST MATCH: backend/app/routes.py:11-14
export type OperationType = 'income' | 'outcome'
export type Category = 'suppliers' | 'sales' | 'operational' | 'administrative' | 'others'
export type BusinessType = 'B2B' | 'B2C'
```

**Critical:** `FinancialMovement.create_date` is `string` (ISO format), not `Date`:

```typescript
export interface FinancialMovement {
  create_date: string  // ISO date "2024-01-15", NOT Date object
  amount: number
  operation_type: OperationType
  category: Category
  business_type: BusinessType
}
```

**Why?** Backend sends `date` Python type → FastAPI converts to ISO 8601 string in JSON → Frontend receives string.

**Rules:**
- ✅ **ALWAYS** keep type literals synchronized with backend
- ✅ **ALWAYS** use `string` for date fields (parse with `new Date(string)` only when needed)
- ✅ **If backend Literal changes:** update corresponding frontend type immediately
- ⚠️ **DO NOT** hardcode type values differently from backend
- ⚠️ **DO NOT** use `Date` as response type; parse client-side only
- 📝 **TODO (Future):** Generate types from OpenAPI schema (openapi-typescript)

### Computed Types
```typescript
export interface KPIMetrics {
  totalIncome: number
  totalOutcome: number
  profit: number
  profitPercent: number  // Percentage as number (0-100)
}

export interface MonthlyDataPoint {
  month: string
  income: number
  outcome: number
  profitPercent: number
}
```

**Rules:**
- ✅ **ALWAYS** compute these types from `FinancialMovement[]` in frontend (see `financial-utils.ts`)
- ✅ **If adding new computed field:** add to interface AND implement in utility function
- ⚠️ **DO NOT** request backend to compute KPIs (keep backend simple, stateless)

## 2. Data Flow & Utilities

**Reference:** [`frontend/src/lib/financial-utils.ts:20-73`](frontend/src/lib/financial-utils.ts)

### KPI Computation
```typescript
export function computeKPIs(movements: FinancialMovement[]): KPIMetrics {
  const totalIncome = movements
    .filter((m) => m.operation_type === "income")
    .reduce((sum, m) => sum + m.amount, 0);
  
  const totalOutcome = movements
    .filter((m) => m.operation_type === "outcome")
    .reduce((sum, m) => sum + m.amount, 0);

  const profit = totalIncome - totalOutcome;
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;

  return { totalIncome, totalOutcome, profit, profitPercent };
}
```

**Rules:**
- ✅ **ALWAYS** handle edge cases: empty array, zero income → 0% profit
- ✅ **ALWAYS** use pure functions (no side effects, same input = same output)
- ✅ **If adding new KPI:** add both computation AND test case in `financial-utils.test.ts`

### Monthly Aggregation
```typescript
export function computeMonthlyData(movements: FinancialMovement[]): MonthlyDataPoint[] {
  const monthlyMap: Record<string, { income: number; outcome: number }> = {};

  for (const m of movements) {
    const yearMonthKey = toYearMonthKey(new Date(m.create_date));
    if (!monthlyMap[yearMonthKey]) {
      monthlyMap[yearMonthKey] = { income: 0, outcome: 0 };
    }
    if (m.operation_type === "income") {
      monthlyMap[yearMonthKey].income += m.amount;
    } else {
      monthlyMap[yearMonthKey].outcome += m.amount;
    }
  }

  return Object.keys(monthlyMap)
    .sort()
    .map((yearMonthKey) => {
      const { income, outcome } = monthlyMap[yearMonthKey];
      const profit = income - outcome;
      const profitPercent = income > 0 ? (profit / income) * 100 : 0;
      return {
        month: formatMonthYearLabel(yearMonthKey),
        income,
        outcome,
        profitPercent,
      };
    });
}
```

**Rules:**
- ✅ **ALWAYS** sort months chronologically before returning
- ✅ **ALWAYS** handle cross-year data (months must be ordered 2025-12, 2026-01, etc.)
- ⚠️ **DO NOT** assume months are pre-sorted from backend
- ⚠️ **DO NOT** hardcode month format

### Formatters
```typescript
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
```

**Rules:**
- ✅ **ALWAYS** use USD without decimals for currency
- ✅ **ALWAYS** use 1 decimal place for percentages
- ⚠️ **DO NOT** hardcode format strings; use `Intl.NumberFormat`

## 3. Component Structure

**Reference:** [`frontend/src/components/`](frontend/src/components/) + [`verification.md` Fase 2, Section 1.1](verification.md#11-estructura-de-carpetas-y-nombrado)

### File Organization
```
frontend/src/
├── components/
│   ├── dashboard/
│   │   ├── dashboard-header.tsx
│   │   ├── kpi-row.tsx
│   │   ├── kpi-card.tsx
│   │   ├── income-outcome-chart.tsx
│   │   └── profit-percent-chart.tsx
│   └── ui/
│       ├── card.tsx
│       └── skeleton.tsx
├── lib/
│   ├── financial-types.ts
│   ├── financial-utils.ts
│   ├── financial-utils.test.ts
│   ├── mock-data.ts       # UNUSED - never import
│   └── utils.ts
├── App.tsx
├── main.tsx
└── index.css
```

**Rules:**
- ✅ **ALWAYS** use PascalCase for component filenames
- ✅ **Components in `components/dashboard/`:** feature-specific, dashboard-only
- ✅ **Components in `components/ui/`:** reusable primitives (Card, Skeleton, etc.)
- ✅ **Functions in `lib/`:** utilities, types, formatters
- ⚠️ **DO NOT** import from `frontend/src/lib/mock-data.ts` (unused, left for reference)
- ⚠️ **DO NOT** mix component and utility logic

### Component Pattern
```typescript
interface KPICardProps {
  label: string
  value: string
  helperText: string
  icon: LucideIcon
  variant: 'income' | 'outcome' | 'profit' | 'profitPercent'
  loading?: boolean
}

const variantStyles: Record<KPICardProps['variant'], { badge: string; icon: string }> = {
  income: {
    badge: 'bg-[var(--income-badge)] text-[var(--income-badge-fg)]',
    icon: 'text-[var(--income-badge-fg)]',
  },
  // ...
}

export function KPICard({ label, value, helperText, icon: Icon, variant, loading }: KPICardProps) {
  const styles = variantStyles[variant]
  if (loading) return <Card><Skeleton .../></Card>
  return <Card>...</Card>
}
```

**Rules:**
- ✅ **ALWAYS** export as named function (not default export)
- ✅ **ALWAYS** define `Props` interface at top of file
- ✅ **ALWAYS** handle `loading` state with Skeleton component
- ✅ **If adding variant:** add to `variantStyles` map
- ⚠️ **DO NOT** hardcode colors; use CSS variables (see Design Tokens section)

## 4. Design Tokens (Tailwind CSS v4)

**Reference:** [`frontend/src/index.css`](frontend/src/index.css) + [`verification.md` Fase 2, Section 1.5](verification.md#15-configuración-de-tailwind-css-v4-con-design-tokens)

### CSS Variables in :root
```css
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

:root {
  --background: oklch(0.97 0.005 240);
  --foreground: oklch(0.15 0.01 240);
  --chart-income: oklch(0.55 0.2 255);
  --chart-outcome: oklch(0.65 0.18 30);
  --chart-profit: oklch(0.6 0.16 160);
  --income-badge: oklch(0.93 0.06 155);
  --income-badge-fg: oklch(0.35 0.12 155);
  --outcome-badge: oklch(0.95 0.06 25);
  --outcome-badge-fg: oklch(0.42 0.15 27);
  --profit-badge: oklch(0.93 0.04 255);
  --profit-badge-fg: oklch(0.38 0.15 255);
  --radius: 0.75rem;
}

.dark {
  /* dark mode overrides */
  --background: oklch(0.13 0.01 240);
  --foreground: oklch(0.94 0.005 240);
  --chart-income: oklch(0.62 0.2 255);
  --chart-outcome: oklch(0.68 0.18 30);
  --chart-profit: oklch(0.65 0.16 160);
  --income-badge: oklch(0.25 0.08 155);
  --income-badge-fg: oklch(0.72 0.16 155);
  --outcome-badge: oklch(0.25 0.07 25);
  --outcome-badge-fg: oklch(0.72 0.16 27);
  --profit-badge: oklch(0.22 0.05 255);
  --profit-badge-fg: oklch(0.72 0.16 255);
}

@theme inline {
  --font-sans: 'Inter', ui-sans-serif, system-ui, sans-serif;
  --color-background: var(--background);
  --color-chart-income: var(--chart-income);
  /* ... 20+ more theme values ... */
}
```

**Rules:**
- ✅ **ALWAYS** use CSS variables for colors (never hardcode hex/rgb)
- ✅ **ALWAYS** use oklch() color space (Tailwind v4 convention)
- ✅ **If adding new metric color:** add to `:root` AND `.dark` selector
- ✅ **If adding new badge variant:** add both `--variant-badge` and `--variant-badge-fg`
- ⚠️ **DO NOT** create `tailwind.config.js` (use `@theme inline` in index.css)
- ⚠️ **DO NOT** hardcode colors in JSX (use `bg-[var(--income-badge)]` syntax)

### Component Color Usage
```typescript
// ✅ CORRECT: Use CSS variable
<Line
  stroke="var(--chart-income)"
  dot={{ fill: 'var(--chart-income)' }}
/>

// ❌ WRONG: Hardcode color
<Line stroke="#55BBFF" dot={{ fill: '#55BBFF' }} />
```

**Rules:**
- ✅ **ALWAYS** pass CSS variable to Recharts `stroke`, `fill` props
- ⚠️ **DO NOT** convert CSS variables to hex in JSX

## 5. Testing Strategy (Vitest)

**Reference:** [`frontend/src/lib/financial-utils.test.ts`](frontend/src/lib/financial-utils.test.ts) + [`frontend/package.json:9-11`](frontend/package.json)

### Test File Location & Naming
```
frontend/src/lib/
├── financial-utils.ts
├── financial-utils.test.ts  # Test file co-located
├── financial-types.ts
└── mock-data.ts
```

**Rules:**
- ✅ **ALWAYS** place test file next to source: `feature.ts` → `feature.test.ts`
- ✅ **ALWAYS** test utility functions (computeKPIs, formatters)
- ⚠️ **Components have NO unit tests** (see `components/dashboard/` — no .test.tsx files)

### Test Structure
```typescript
import { describe, expect, it } from "vitest";
import { computeKPIs, computeMonthlyData, formatCurrency, formatPercent } from "./financial-utils";
import type { FinancialMovement } from "./financial-types";

const sampleMovements: FinancialMovement[] = [
  { create_date: "2024-01-10", amount: 1000, operation_type: "income", ... },
  { create_date: "2024-01-15", amount: 250, operation_type: "outcome", ... },
];

describe("computeKPIs", () => {
  it("calculates totals and profit values", () => {
    const metrics = computeKPIs(sampleMovements);
    expect(metrics).toEqual({
      totalIncome: 1500,
      totalOutcome: 250,
      profit: 1250,
      profitPercent: (1250 / 1500) * 100,
    });
  });

  it("returns 0 profitPercent when there is no income", () => {
    const onlyOutcomes = [{ ..., operation_type: "outcome", ... }];
    const metrics = computeKPIs(onlyOutcomes);
    expect(metrics.profitPercent).toBe(0);
  });
});
```

**Rules:**
- ✅ **ALWAYS** test edge cases (empty array, zero income, cross-year data)
- ✅ **If modifying utility function:** add test case first
- ✅ **ALWAYS** use sample data with deterministic dates
- ⚠️ **DO NOT** test components in isolation (components test via integration, if at all)

### Running Tests
```bash
docker compose exec frontend npm test -- --run
npm test -- --run              # From frontend/ directory
npm test:coverage              # With coverage report
```

**Rules:**
- ✅ **ALWAYS** run tests after modifying utilities
- ✅ **If adding new test file:** ensure it matches pattern `*.test.ts`

## 6. Path Alias Configuration

**Reference:** [`frontend/tsconfig.app.json:12-14`](frontend/tsconfig.app.json) + [`frontend/vite.config.ts:10`](frontend/vite.config.ts)

### TypeScript Config
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### Vite Config
```typescript
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

**Rules:**
- ✅ **ALWAYS** use `@/` prefix for imports from `src/`
  - `@/components/dashboard/kpi-card`
  - `@/lib/financial-types`
  - `@/lib/financial-utils`
- ⚠️ **DO NOT** use relative paths like `../lib/`
- ⚠️ **DO NOT** change alias without updating both tsconfig and vite.config

## 7. Linting Configuration

**Reference:** [`frontend/eslint.config.js`](frontend/eslint.config.js)

```javascript
export default defineConfig([
  globalIgnores(["dist", "coverage"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
  },
]);
```

**Rules:**
- ✅ **ALWAYS** run `npm run lint` before committing
- ✅ **If linter fails:** fix error, do NOT disable rule without review
- ⚠️ **DO NOT** add custom ESLint rules (use defaults)
- ⚠️ **DO NOT** disable recommended rules

## 8. Files to Never Import or Modify

**Reference:** [`frontend/src/lib/mock-data.ts`](frontend/src/lib/mock-data.ts) + [`verification.md` Fase 2, Section 2.11](verification.md#211-unused-mock-data-in-frontend)

### Unused Mock Data
```typescript
// ❌ NEVER import this file
import { mockMovements } from "@/lib/mock-data";

// ✅ ALWAYS fetch from backend
const response = await fetch(`${API_BASE_URL}/api/metrics`);
const movements = await response.json();
```

**Rules:**
- ⚠️ **DO NOT** import `frontend/src/lib/mock-data.ts` anywhere in code
- ⚠️ **DO NOT** modify `mock-data.ts` (left for reference only)
- 📝 **Future:** Delete or use in Storybook

## Validation Checklist

Before committing frontend changes:

- [ ] TypeScript types match backend Literals (OperationType, Category, BusinessType)
- [ ] `create_date` is `string` not `Date`
- [ ] All utility functions have test cases
- [ ] All new KPIs computed in `computeMonthlyData` or `computeKPIs`
- [ ] All component colors use CSS variables (`var(--...)`)
- [ ] No hardcoded colors in JSX or Tailwind classes
- [ ] Components use `@/` path alias for imports
- [ ] All components export as named functions with Props interface
- [ ] Loading states use `Skeleton` component
- [ ] `npm test -- --run` passes all tests
- [ ] `npm run lint` passes without errors
- [ ] No imports from `frontend/src/lib/mock-data.ts`

---

**Last Updated:** 2026-12-04  
**Author:** Coding Agent Guidance  
**Status:** Active
