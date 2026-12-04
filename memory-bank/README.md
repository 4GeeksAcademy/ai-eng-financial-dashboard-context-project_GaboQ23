# 🧠 Memory Bank — Financial Metrics Dashboard

**Last Updated:** 2026-12-04  
**Purpose:** Persistent project context for agents and developers  
**Verification:** All content backed by exact code citations

---

## 📋 Contents

This directory contains 5 key reference documents:

### 1. [`product-context.md`](product-context.md)
**What it covers:**
- Product name, purpose, and business domain
- Core entities and operations (income, outcome, categories, segments)
- Implemented features in backend API and frontend UI
- Real data: 360 mock movements annually with deterministic `seed=42`

**When to read:** Understanding product scope and capabilities  
**Update trigger:** New features added to dashboard or API endpoints

---

### 2. [`architecture.md`](architecture.md)
**What it covers:**
- Stack technology with exact versions (`package.json`, `requirements.txt`)
- Service architecture (frontend 5173, backend 8000, debugpy 5678)
- Vite proxy config and Docker networking
- Data models and API contracts (Pydantic models, TypeScript interfaces)
- Request-response flow with examples

**When to read:** Before deploying, changing infrastructure, or modifying API  
**Update trigger:** Version bumps, new services, port changes, model schema updates

---

### 3. [`current-state.md`](current-state.md)
**What it covers:**
- Operational status (services running, test suites passing)
- Backend test count and frontend test coverage
- Known limitations (simulated data, mock-data unused, no component tests)
- Gaps between backend endpoints and frontend consumption

**When to read:** Assessing project readiness, planning refactors  
**Update trigger:** Test suite results change, new limitations discovered, features completed

---

### 4. [`decisions.md`](decisions.md)
**What it covers:**
- Key architectural decisions and their rationale
- Conventions observed in codebase (KPI computation location, CSS tokens, CORS policy)
- Design patterns used (Pydantic models, React hooks, Tailwind utilities)
- Trade-offs made (client-side KPI calc, hardcoded seed, open CORS in dev)

**When to read:** Understanding why code is organized this way  
**Update trigger:** Major refactors, pattern deviations, new conventions established

---

### 5. [`README.md`](README.md) ← You Are Here

Index and update guidance for the entire memory bank.

---

## 🔄 Update Triggers & Workflow

| File | Trigger | Action |
|------|---------|--------|
| **product-context.md** | New feature shipped | Document feature in "Implemented Features" section |
| **architecture.md** | Dependency upgrade, service added, port changed | Update version, describe change with file citations |
| **current-state.md** | Tests run, new limitations found, feature completed | Refresh status table, describe gap or resolution |
| **decisions.md** | Architectural change, pattern deviation | Add decision + rationale + file citations |

---

## ✅ Verification Rules

Each file in this memory bank **MUST:**
- ✅ Cite exact file paths (e.g., `frontend/package.json`, `backend/app/routes.py:255-266`)
- ✅ Reference line numbers where applicable
- ✅ Never invent metrics, features, or technical details
- ✅ Reflect current code state (not aspirational)
- ✅ Include evidence link in every technical claim

**Anti-pattern:** ❌ "The backend supports 20 endpoints" (invent without counting)  
**Correct:** ✅ "The backend exposes 9 endpoints; see [`backend/app/routes.py`](backend/app/routes.py) lines 244–386" (counted, cited)

---

## 🎯 For Agents & Developers

Before starting work:
1. ✅ Skim **`product-context.md`** (3 min) — Understand what you're building
2. ✅ Review **`architecture.md`** (5 min) — Know the technical foundation
3. ✅ Check **`current-state.md`** (3 min) — See what works, what doesn't
4. ✅ Consult **`decisions.md`** (5 min) — Learn why things are organized this way

After making changes:
1. ✅ Update relevant memory bank file(s)
2. ✅ Cite your changes in commit messages
3. ✅ Run tests to verify no breakage

---

## 📞 Cross-References

| Document | Links To |
|----------|----------|
| Memory Bank | `.agents/rules/`, `verification.md`, `HANDOVER-SUMMARY.md` |
| Product Context | Backend endpoints, frontend components |
| Architecture | Stack files, Dockerfiles, config files |
| Current State | Test files, known gaps |
| Decisions | Architecture files, conventional code patterns |

---

## 📝 Version History

| Version | Date | Changes |
|---------|------|---------|
| **1.0** | 2026-12-04 | Initial creation (Phase 4) |

---

**Status:** ✅ Active and maintained  
**Last Verified:** 2026-12-04 02:52:43 UTC
