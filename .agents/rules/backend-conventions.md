---
title: "Backend Conventions & Models"
description: "Rules for FastAPI endpoint design, Pydantic models, type hints, and testing. Maps to verification.md Fase 2 (Backend Conventions)."
globs: ["backend/app/routes.py", "backend/app/main.py", "backend/tests/**/*.py", "backend/requirements.txt"]
alwaysApply: true
---

# Backend Conventions & Models

## 1. Pydantic Model Contracts

**Reference:** [`backend/app/routes.py:11-65`](backend/app/routes.py) + [`verification.md` Fase 2, Section 1.2](verification.md#12-modelos-de-datos-y-contrato-api)

### Type Literals (Enums)
All categorical data use `Literal` types at module level:

```python
from typing import Literal

OperationType = Literal["income", "outcome"]
Category = Literal["suppliers", "sales", "operational", "administrative", "others"]
BusinessType = Literal["B2B", "B2C"]
GroupBy = Literal["day", "week", "month"]
```

**Rules:**
- ✅ **ALWAYS** use `Literal` for categorical fields (not Enum)
- ✅ **If adding new category:** update `Category` Literal
- ✅ **If adding new operation type:** update `OperationType` Literal
- ⚠️ **DO NOT** mix `Literal` and string validation
- ⚠️ **DO NOT** add values to Literal without coordinating with frontend types (see `frontend-conventions.md`)

### BaseModel Classes
All request/response schemas inherit from `pydantic.BaseModel`:

```python
from pydantic import BaseModel
from datetime import date

class FinancialMovement(BaseModel):
    create_date: date  # Python date, converted to ISO string in JSON
    amount: float
    operation_type: OperationType
    category: Category
    business_type: BusinessType

class MetricsSummaryItem(BaseModel):
    period: str
    income: float
    outcome: float
    net: float
```

**Rules:**
- ✅ **ALWAYS** use `date` type for dates (FastAPI auto-converts to ISO 8601 string in response)
- ✅ **ALWAYS** use `float` for monetary amounts
- ✅ **If adding new response model:** create new `BaseModel` class, do NOT reuse existing
- ⚠️ **DO NOT** use `datetime` without timezone (use `date` for financial dates)
- ⚠️ **DO NOT** use custom serializers unless absolutely necessary (FastAPI handles most)

**Critical:** Frontend expects `create_date: string // ISO date` (see [`frontend/src/lib/financial-types.ts:7`](frontend/src/lib/financial-types.ts)). FastAPI automatically converts Python `date` to `"2024-01-15"` in JSON responses.

## 2. Endpoint Design

**Reference:** [`backend/app/routes.py:248-388`](backend/app/routes.py)

### Route Decorator & Response Model
```python
from fastapi import APIRouter, Query

@router.get("/api/metrics", response_model=list[FinancialMovement])
def get_metrics(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    category: Category | None = Query(default=None),
    operation_type: OperationType | None = Query(default=None),
) -> list[FinancialMovement]:
    # ...
```

**Rules:**
- ✅ **ALWAYS** use `@router.get(path, response_model=Type)` decorator
- ✅ **ALWAYS** define `response_model` to enable OpenAPI schema generation
- ✅ **ALWAYS** use `Query(...)` for query parameters
- ✅ **If adding optional filter:** use `Type | None = Query(default=None)`
- ✅ **If adding required parameter:** use `Type = Query(...)`  (ellipsis = required)
- ⚠️ **DO NOT** use hardcoded paths; path must match `/api/*` pattern

### Query Parameter Validation
```python
@router.get("/api/metrics/categories/top", response_model=list[TopCategoryItem])
def get_top_categories(
    operation_type: OperationType = Query(default="outcome"),
    limit: int = Query(default=5, ge=1, le=20),  # Validation: 1 ≤ limit ≤ 20
    start_date: date | None = Query(default=None),
    # ...
) -> list[TopCategoryItem]:
```

**Rules:**
- ✅ **ALWAYS** use `ge=1, le=20` constraints for numeric ranges
- ✅ **If adding percentage field:** use `0.0 ≤ value ≤ 100.0` (via `ge`, `le`)
- ⚠️ **DO NOT** accept unlimited `limit` parameter
- ⚠️ **DO NOT** accept negative amounts or dates

## 3. Business Logic & Data Generation

**Reference:** [`backend/app/routes.py:68-240`](backend/app/routes.py)

### Mock Data Generation
```python
def generate_mock_movements(seed: int | None = None) -> list[FinancialMovement]:
    if seed is not None:
        random.seed(seed)
    today = date.today()
    movements: list[FinancialMovement] = []
    for month in range(1, 13):
        income_probability = random.uniform(0.45, 0.7)
        for _ in range(30):
            movements.append(_build_movement(month, income_probability, today))
    movements.sort(key=lambda item: item.create_date)
    return movements
```

**Rules:**
- ✅ **ALWAYS** call `generate_mock_movements(seed=42)` in every endpoint
- ✅ **ALWAYS** sort movements chronologically before returning
- ⚠️ **DO NOT** cache movements globally (generate fresh in each endpoint for consistency)
- ⚠️ **DO NOT** randomize seed per request

### Filtering Functions
```python
def filter_movements(
    movements: list[FinancialMovement],
    start_date: date | None,
    end_date: date | None,
    category: Category | None,
    operation_type: OperationType | None,
) -> list[FinancialMovement]:
    filtered = filter_movements_by_date(movements, start_date, end_date)
    if category is not None:
        filtered = [m for m in filtered if m.category == category]
    if operation_type is not None:
        filtered = [m for m in filtered if m.operation_type == operation_type]
    return filtered
```

**Rules:**
- ✅ **ALWAYS** apply filters in consistent order (date → category → operation_type)
- ✅ **If adding new filter:** use same pattern (optional, None check, list comprehension)
- ✅ **ALWAYS** combine filters with AND logic (all conditions must match)
- ⚠️ **DO NOT** add OR logic without explicit documentation
- ⚠️ **DO NOT** mutate input lists; return new filtered list

## 4. CORS & Middleware

**Reference:** [`backend/app/main.py:1-11`](backend/app/main.py)

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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

**Rules:**
- ✅ **ALWAYS** include CORSMiddleware for local dev
- ✅ **If deploying to production:** restrict `allow_origins` to specific domains
- ⚠️ **DO NOT** change middleware order (must be added before router)
- ⚠️ **DO NOT** remove `app.include_router(router)` without updating imports

## 5. Testing Strategy (pytest)

**Reference:** [`backend/tests/test_routes.py`](backend/tests/test_routes.py) + [`backend/requirements.txt`](backend/requirements.txt)

### Test Imports & Setup
```python
from datetime import date
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
```

**Rules:**
- ✅ **ALWAYS** use `TestClient` from FastAPI for endpoint testing
- ✅ **ALWAYS** import app from `app.main`, not routes
- ✅ **If testing filters:** use `generate_mock_movements(seed=42)` for consistency

### Test Naming & Assertions
```python
def test_health_endpoint_returns_ok():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

def test_metrics_endpoint_respects_date_filters():
    base_response = client.get("/api/metrics")
    assert base_response.status_code == 200
    first_date = base_response.json()[0]["create_date"]

    response = client.get(
        "/api/metrics",
        params={"start_date": first_date, "end_date": first_date},
    )
    assert response.status_code == 200
    payload = response.json()
    assert all(item["create_date"] == first_date for item in payload)
```

**Rules:**
- ✅ **ALWAYS** test endpoint status code (200, 400, etc.)
- ✅ **ALWAYS** test response structure (keys, types)
- ✅ **If adding new filter:** write test with `params={"key": "value"}`
- ✅ **If adding new endpoint:** write 2-3 tests (happy path + edge cases)
- ⚠️ **DO NOT** test without `seed=42` (data must be deterministic)
- ⚠️ **DO NOT** hardcode expected values without verifying with actual data

### Running Tests
```bash
docker compose exec backend pytest -v
```

**Rules:**
- ✅ **ALWAYS** run tests after modifying business logic
- ✅ **If adding new test file:** ensure it's in `backend/tests/`
- ⚠️ **DO NOT** commit without all tests passing

## 6. Dependencies (requirements.txt)

**Reference:** [`backend/requirements.txt`](backend/requirements.txt)

```
fastapi
uvicorn[standard]
debugpy
pytest
pytest-cov
httpx
```

**Rules:**
- ✅ **If adding new dependency:** add to `requirements.txt` and test with `docker compose up --build`
- ✅ **ALWAYS** pin versions for production (future)
- ⚠️ **DO NOT** add debug dependencies to production image

## Validation Checklist

Before committing backend changes:

- [ ] All Pydantic models inherit from `BaseModel`
- [ ] All categorical fields use `Literal` types
- [ ] All endpoints decorated with `@router.get(..., response_model=...)`
- [ ] All query params use `Query(...)` with validation constraints
- [ ] All endpoints call `generate_mock_movements(seed=42)`
- [ ] All filters apply consistently (date → category → type)
- [ ] All responses include date as Python `date` type (FastAPI converts to ISO string)
- [ ] `pytest -v` passes all tests
- [ ] No test data hardcoded (use `seed=42` for determinism)
- [ ] CORS middleware present and configured

---

**Last Updated:** 2026-12-04  
**Author:** Coding Agent Guidance  
**Status:** Active
