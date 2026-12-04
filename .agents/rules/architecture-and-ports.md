---
title: "Architecture & Port Configuration"
description: "Rules for Docker container ports, service networking, and API proxy configuration. Maps to verification.md Fase 1 (Servicios y Arranque)."
globs: ["docker-compose.yml", "frontend/vite.config.ts", "frontend/.env*", "backend/Dockerfile", "frontend/Dockerfile"]
alwaysApply: true
---

# Architecture & Port Configuration

## 1. Service Ports (Immutable)

**Reference:** [`docker-compose.yml`](docker-compose.yml) + [`verification.md` Fase 1, Section 1](verification.md#1-servicios-y-arranque-verificado)

### Frontend Service
- **Port:** `5173:5173` (Vite dev server)
- **Base image:** `node:24-alpine` (see [`frontend/Dockerfile:1`](frontend/Dockerfile))
- **Command:** `npm run dev -- --host 0.0.0.0 --port 5173` (see [`frontend/Dockerfile:10`](frontend/Dockerfile))
- ⚠️ **DO NOT** change exposed port in `docker-compose.yml`
- ⚠️ **DO NOT** change `--host` or `--port` flags in Dockerfile CMD

### Backend Service
- **Port:** `8000:8000` (FastAPI/Uvicorn)
- **Port:** `5678:5678` (debugpy Python debugger)
- **Base image:** `python:3.13-slim` (see [`backend/Dockerfile:1`](backend/Dockerfile))
- **Command:** Python debugpy + Uvicorn (see [`backend/Dockerfile:9`](backend/Dockerfile))
  ```python
  python -m debugpy --listen 0.0.0.0:5678 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
  ```
- ⚠️ **DO NOT** change `8000` or `5678` without updating `docker-compose.yml` AND frontend proxy

## 2. Frontend API Proxy (Mandatory)

**Reference:** [`frontend/vite.config.ts:10-15`](frontend/vite.config.ts)

The Vite development server proxies all `/api/*` requests to backend:

```typescript
proxy: {
  "/api": {
    target: "http://backend:8000",  // Docker hostname
    changeOrigin: true,
  },
},
```

**Rules:**
- ✅ **ALWAYS** use `http://backend:8000` (Docker hostname, NOT `localhost`)
- ✅ **ALWAYS** keep proxy target unchanged in Codespaces and local Docker Compose
- ⚠️ **DO NOT** change `changeOrigin: true`
- ⚠️ **DO NOT** add regex rewriting unless absolutely necessary

**Why?** In Docker Compose, `backend` resolves to the backend service IP. In Codespaces, port-forwarding preserves this hostname. Frontend fetch to `${API_BASE_URL}/api/metrics` with empty `API_BASE_URL` hits the proxy, which routes to backend service.

## 3. Environment Variables (VITE_API_BASE_URL)

**Reference:** [`frontend/src/App.tsx:13`](frontend/src/App.tsx) + `frontend/.env.example` (restricted by policy)

### Local & Codespaces (Default)
```typescript
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
```

- **VITE_API_BASE_URL:** undefined (empty string default)
- **Frontend fetch:** `${API_BASE_URL}/api/metrics` → `/api/metrics` (proxy takes it)
- ✅ **ALWAYS** keep `VITE_API_BASE_URL` empty in Codespaces and local dev
- ⚠️ **DO NOT** set `VITE_API_BASE_URL=http://localhost:8000` locally (breaks proxy)

### Production (Future)
If deploying to production:
- Set `VITE_API_BASE_URL=https://api.example.com` in `.env` before build
- Frontend will fetch from `https://api.example.com/api/metrics`

**Rule:** Never hardcode origin in source; always use env var fallback to proxy.

## 4. Backend Mock Data Determinism

**Reference:** [`backend/app/routes.py:94-97, 255, 264, 277, 295, 311, 350, 370, 386`](backend/app/routes.py)

### Current Behavior
Every endpoint calls `generate_mock_movements(seed=42)`:

```python
def generate_mock_movements(seed: int | None = None) -> list[FinancialMovement]:
    if seed is not None:
        random.seed(seed)
    # ... generate 360 movements
    
# Every endpoint:
movements = generate_mock_movements(seed=42)  # DETERMINISTIC
```

**Why seed=42?** Ensures consistent test data across environments.

**Rules:**
- ✅ **ALWAYS** use `seed=42` for consistency
- ✅ **If adding new data generation:** call `generate_mock_movements(seed=42)` in every endpoint
- ⚠️ **DO NOT** randomize seed per request (`random.seed()` without arg)
- ⚠️ **DO NOT** add env var to override seed (breaks test reproducibility)
- 📝 **TODO (Future):** Replace hardcoded seed with actual database connection

## 5. CORS Configuration

**Reference:** [`backend/app/main.py:5-9`](backend/app/main.py)

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Open for local/Codespaces dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Rules:**
- ✅ **For development:** CORS fully open (`allow_origins=["*"]`)
- ⚠️ **For production:** Restrict to known origins (e.g., `["https://dashboard.example.com"]`)
- ✅ **If adding frontend origin:** update `allow_origins` list in `backend/app/main.py`

## Validation Checklist

Before committing changes to ports/proxy/env:

- [ ] `docker-compose.yml` ports unchanged (5173, 8000, 5678)
- [ ] `frontend/vite.config.ts` proxy target still `http://backend:8000`
- [ ] `VITE_API_BASE_URL` empty or undefined in local dev
- [ ] All 8 backend endpoints still use `seed=42`
- [ ] Backend Dockerfile CMD unchanged (debugpy + uvicorn)
- [ ] `docker compose up --build -d` and `curl http://localhost:5173` returns frontend
- [ ] `curl http://localhost:8000/health` returns `{"status": "ok"}`

---

**Last Updated:** 2026-12-04  
**Author:** Coding Agent Guidance  
**Status:** Active
