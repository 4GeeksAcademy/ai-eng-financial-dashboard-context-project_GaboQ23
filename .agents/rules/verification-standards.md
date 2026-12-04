---
title: "Verification Standards & Quality Gates"
description: "Rules for evidence-based changes, testing requirements, and code review. Maps to verification.md Fase 2 (Riesgos de Edición)."
globs: ["**/*.ts", "**/*.tsx", "**/*.py", "docker-compose.yml", "verification.md"]
alwaysApply: true
---

# Verification Standards & Quality Gates

## 1. Evidence-Based Changes (Mandatory)

**Reference:** [`verification.md` Fase 2, Section 2 (Riesgos de Edición)`](verification.md#2-riesgos-de-edición-para-coding-agents)

Before claiming any fact about ports, endpoints, or dependencies, **ALWAYS cite exact file path and line number.**

### Allowed Claims with Evidence
- ✅ "Frontend listens on port 5173" → cite [`docker-compose.yml`](docker-compose.yml) + [`frontend/Dockerfile:10`](frontend/Dockerfile)
- ✅ "Backend Pydantic model uses `date` type" → cite [`backend/app/routes.py:23`](backend/app/routes.py)
- ✅ "Frontend expect string ISO date" → cite [`frontend/src/lib/financial-types.ts:7`](frontend/src/lib/financial-types.ts)
- ✅ "Vite proxy routes `/api` to backend" → cite [`frontend/vite.config.ts:10-15`](frontend/vite.config.ts)

### Disallowed Claims (Generic Advice)
- ❌ "Use best practices for ports" (no evidence)
- ❌ "Consider adding environment variables" (not in codebase)
- ❌ "Database design should use normalization" (outside project scope)
- ❌ "Consider React hooks best practices" (generic, no verification.md ref)

**Rule:** Every architectural decision must map to actual code in this project or risk documentation.

## 2. File Path Verification

**Reference:** [`verification.md` Section 3](verification.md#3-tabla-resumen-de-riesgos)

Before editing any file, verify its actual location:

### Backend Paths
```
❌ WRONG: backend/routes.py          → Pydantic models not defined here
✅ CORRECT: backend/app/routes.py    → Models, endpoints defined here

❌ WRONG: backend/app/models.py      → No such file exists
✅ CORRECT: backend/app/routes.py    → Models in same file as routes

❌ WRONG: backend/settings.py        → No configuration file
✅ CORRECT: backend/app/main.py      → App config (no env vars)
```

### Frontend Paths
```
❌ WRONG: frontend/src/types.ts      → No single types file
✅ CORRECT: frontend/src/lib/financial-types.ts → Types live in lib/

❌ WRONG: frontend/src/api.ts        → No API module
✅ CORRECT: frontend/src/App.tsx → Fetch logic in main component

❌ WRONG: frontend/tailwind.config.js → No config file (Tailwind v4 inline)
✅ CORRECT: frontend/src/index.css    → @theme inline, @custom-variant
```

**Rule:** Always verify path exists before referencing it.

## 3. Port & Networking Verification

**Reference:** [`verification.md` Fase 1, Section 1](verification.md#1-servicios-y-arranque-verificado) + [`architecture-and-ports.md`](/.agents/rules/architecture-and-ports.md)

### Allowed Port Claims
- ✅ "Frontend runs on 5173" → verify in [`docker-compose.yml`](docker-compose.yml) + [`frontend/Dockerfile:10`](frontend/Dockerfile)
- ✅ "Backend runs on 8000" → verify in [`docker-compose.yml`](docker-compose.yml) + [`backend/Dockerfile:9`](backend/Dockerfile)
- ✅ "debugpy runs on 5678" → verify in [`docker-compose.yml`](docker-compose.yml) + [`backend/Dockerfile:9`](backend/Dockerfile)
- ✅ "Proxy routes `/api` to `http://backend:8000`" → verify in [`frontend/vite.config.ts:12`](frontend/vite.config.ts)

### Disallowed Port Changes
- ❌ "Change frontend to 3000" (no verification for why)
- ❌ "Use localhost:5000 instead of 8000" (breaks Docker networking)
- ❌ "Remove debugpy port 5678" (no documented reason)

**Rule:** Port changes require:
1. Evidence from verified code path
2. Update to `docker-compose.yml` AND corresponding Dockerfile
3. Update to `frontend/vite.config.ts` proxy if backend port changes
4. All tests passing

## 4. Endpoint Verification

**Reference:** [`verification.md` Fase 1, Section 4](verification.md#4-urls-y-acceso-real) + [`backend-conventions.md`](/.agents/rules/backend-conventions.md)

### Endpoints Exist (Verified)
```bash
✅ GET /health → returns {"status": "ok"}
✅ GET /api/metrics → returns FinancialMovement[]
✅ GET /api/metrics/facets → returns MetricsFacets
✅ GET /api/metrics/summary → returns MetricsSummaryItem[]
✅ GET /api/metrics/categories/top → returns TopCategoryItem[]
✅ GET /api/metrics/comparison → returns MetricsComparison
✅ GET /api/metrics/alerts → returns MetricsAlert[]
✅ GET /api/metrics/b2b → returns FinancialMovement[] (B2B only)
✅ GET /api/metrics/b2c → returns FinancialMovement[] (B2C only)
```

**Reference:** [`backend/app/routes.py:243-388`](backend/app/routes.py)

### Before Adding New Endpoint

1. ✅ Document in `backend-conventions.md` with path and response model
2. ✅ Implement in [`backend/app/routes.py`](backend/app/routes.py)
3. ✅ Add test case in [`backend/tests/test_routes.py`](backend/tests/test_routes.py)
4. ✅ Verify `pytest -v` passes
5. ✅ Document frontend consumption or note as "unused" with 📝 TODO

### Before Removing Endpoint

1. ✅ Verify frontend does NOT call it (grep `api/metrics/alerts`, etc.)
2. ✅ Check `backend/tests/` for direct test dependency
3. ✅ Document removal reason in commit message
4. ✅ Delete test case

**Rule:** No orphaned endpoints; all endpoints must have tests and documented usage.

## 5. Type & Contract Verification

**Reference:** [`verification.md` Fase 2, Section 2.1, 2.7](verification.md#21-acoplamiento-fuerte-api-response-date-type) + [`frontend-conventions.md`](/.agents/rules/frontend-conventions.md)

### Date Type Consistency
- ✅ Backend sends: `date` Python type → JSON: `"2024-01-15"` (string)
- ✅ Frontend receives: `string // ISO date`
- ✅ Parse with: `new Date("2024-01-15")` ONLY when needed for calculations

**Before changing date handling:**
1. Verify backend `create_date: date` in [`backend/app/routes.py:23`](backend/app/routes.py)
2. Verify frontend `create_date: string` in [`frontend/src/lib/financial-types.ts:7`](frontend/src/lib/financial-types.ts)
3. Verify FastAPI auto-conversion in response
4. Test with `curl http://localhost:8000/api/metrics | jq '.[0].create_date'`

### Literal Type Consistency
- ✅ Backend: [`backend/app/routes.py:11-14`](backend/app/routes.py)
  ```python
  OperationType = Literal["income", "outcome"]
  Category = Literal["suppliers", "sales", "operational", "administrative", "others"]
  ```
- ✅ Frontend: [`frontend/src/lib/financial-types.ts:1-3`](frontend/src/lib/financial-types.ts)
  ```typescript
  export type OperationType = 'income' | 'outcome'
  export type Category = 'suppliers' | 'sales' | 'operational' | 'administrative' | 'others'
  ```

**Before adding new Literal value:**
1. Add to backend Literal
2. Add to frontend type
3. Add test case for new value
4. Verify both tests pass

**Rule:** Types must be synchronized; no backend-only values or frontend-only enums.

## 6. Mock Data & Determinism

**Reference:** [`verification.md` Fase 2, Section 2.2](verification.md#22-hardcoded-seed-y-mock-data-en-memoria) + [`architecture-and-ports.md`](/.agents/rules/architecture-and-ports.md#4-backend-mock-data-determinism)

### Current Hardcoded Seed
Every endpoint in [`backend/app/routes.py`](backend/app/routes.py) uses `seed=42`:

```python
# Lines 255, 264, 277, 295, 311, 350, 370, 386
movements = generate_mock_movements(seed=42)
```

**Before modifying mock data:**
1. ✅ Verify ALL 8 endpoints still use `seed=42`
2. ✅ Verify test data is deterministic (same seed = same output)
3. ⚠️ **DO NOT** randomize seed per request
4. ⚠️ **DO NOT** add env var to override seed

**When adding new endpoint:**
1. ✅ Call `generate_mock_movements(seed=42)` in new endpoint
2. ✅ Write test with deterministic data

**Rule:** Determinism is non-negotiable; tests depend on `seed=42` consistency.

## 7. Test Execution (Before Commit)

**Reference:** [`verification.md` Fase 2, Section 1.4](verification.md#14-testing-strategy) + [`backend-conventions.md` Section 5](/.agents/rules/backend-conventions.md#5-testing-strategy-pytest)

### Backend Tests
```bash
# From project root:
docker compose exec backend pytest -v

# Expected output:
# test_generate_mock_movements_returns_full_year_sorted_data PASSED
# test_filter_movements_by_date_includes_range_edges PASSED
# test_health_endpoint_returns_ok PASSED
# test_metrics_endpoint_respects_date_filters PASSED
# ===== 4 passed in X.XXs =====
```

**Rules:**
- ✅ **ALWAYS** run `pytest -v` after modifying backend logic
- ✅ **If adding new filter:** write test with `params={"key": "value"}`
- ⚠️ **DO NOT** commit if `pytest` fails
- ⚠️ **DO NOT** commit if test file missing (every route needs test)

### Frontend Tests
```bash
# From project root:
docker compose exec frontend npm test -- --run

# Expected output:
# ✓ computeKPIs (n ms)
# ✓   calculates totals and profit values
# ✓   returns 0 profitPercent when there is no income
# ✓ computeMonthlyData (n ms)
# ✓   returns chronological year-month points with aggregated totals
# ✓ formatters (n ms)
# ✓   formats currency without decimals
# ✓   formats percent with one decimal
# 
# Test Files  1 passed (1)
# Tests  7 passed (7)
```

**Rules:**
- ✅ **ALWAYS** run `npm test -- --run` after modifying utilities
- ✅ **If modifying utility function:** update corresponding test
- ⚠️ **DO NOT** commit if tests fail
- ⚠️ **Components have NO tests** (accepted limitation, see `frontend-conventions.md`)

## 8. Health Checks & Verification

**Reference:** [`verification.md` Fase 1, Section 3](verification.md#3-verificación-de-salud-y-endpoints-de-estado)

### Manual Verification After Changes
```bash
# Start services
docker compose up --build -d

# Wait for services to be ready
sleep 5

# Backend health
curl http://localhost:8000/health
# Expected: {"status":"ok"}

# Frontend availability
curl http://localhost:5173
# Expected: HTML response (index.html)

# API endpoint
curl http://localhost:8000/api/metrics | jq '.[0]'
# Expected: {"create_date":"...", "amount":..., "operation_type":"income", ...}

# Frontend proxy (via frontend port)
curl http://localhost:5173/api/metrics | jq '.[0]'
# Expected: Same as above (proxy redirects to backend)
```

**Rules:**
- ✅ **ALWAYS** verify health endpoint returns `{"status": "ok"}`
- ✅ **ALWAYS** verify frontend homepage loads
- ✅ **ALWAYS** verify `/api/metrics` returns valid data
- ⚠️ **DO NOT** assume services are ready immediately after `docker compose up`

## 9. Documentation Updates

**Reference:** [`verification.md`](verification.md) (all phases)

### When to Update Documentation

| Change | Update Required | File |
|--------|-----------------|------|
| Add new endpoint | ✅ | [`backend-conventions.md`](/.agents/rules/backend-conventions.md) + test + verification.md |
| Add new type Literal | ✅ | [`frontend-conventions.md`](/.agents/rules/frontend-conventions.md) + types in both backend/frontend |
| Modify port mapping | ✅ | [`architecture-and-ports.md`](/.agents/rules/architecture-and-ports.md) + docker-compose.yml |
| Add new CSS variable | ✅ | [`frontend-conventions.md`](/.agents/rules/frontend-conventions.md) + index.css |
| Bug fix (no API change) | ⚠️ Optional | Update verification.md if architectural impact |

**Rule:** No silent API changes; documentation must stay in sync with code.

## 10. Validation Checklist (Pre-Commit)

Before submitting any change:

### Code Changes
- [ ] File path verified in project structure
- [ ] No hardcoded ports, URLs, or hostnames (except `http://backend:8000`)
- [ ] All types synchronized between backend Python and frontend TypeScript
- [ ] No imports from unused files (`frontend/src/lib/mock-data.ts`)
- [ ] All Pydantic models in backend use `date` for dates, `float` for amounts
- [ ] All TypeScript types use `string` for dates (ISO format)
- [ ] New endpoints use `seed=42` for determinism
- [ ] Backend tests pass: `docker compose exec backend pytest -v`
- [ ] Frontend tests pass: `docker compose exec frontend npm test -- --run`
- [ ] No linting errors: `npm run lint` (frontend)

### Documentation
- [ ] This change mentioned in relevant rule file (`.agents/rules/*.md`)
- [ ] Verification.md updated if architectural impact
- [ ] Every claim about ports/endpoints cites source file + line
- [ ] No generic advice without evidence link

### Live Verification
- [ ] `docker compose up --build -d`
- [ ] `curl http://localhost:8000/health` returns ok
- [ ] `curl http://localhost:8000/api/metrics | jq` returns valid data
- [ ] Frontend loads at `http://localhost:5173`

---

**Last Updated:** 2026-12-04  
**Author:** Coding Agent Guidance  
**Status:** Active
