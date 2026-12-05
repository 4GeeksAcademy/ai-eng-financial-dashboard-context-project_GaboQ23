# Frontend Specifications — Financial Metrics Dashboard

## 📖 Documento de Entrada

Este directorio contiene la **especificación completa** del frontend para las tres nuevas funcionalidades del Financial Metrics Dashboard. Cualquier desarrollador o agente de implementación debe leer este documento antes de comenzar.

**No hagas preguntas sobre requisitos; toda la información necesaria está en estos archivos.**

---

## 📑 Índice de Artefactos

| Artefacto | Propósito | Lectura requerida |
|-----------|-----------|------------------|
| [`./pm-brief.md`](./pm-brief.md) | Requisitos originales del PM (inmutable) | Sí, para entender el contexto y alcance |
| [`./verification.md`](./verification.md) | Verificación de API, decisiones arquitectónicas (8 decisiones) | Sí, para entender las restricciones del backend y reglas de frontend |
| [`./api-types.ts`](./api-types.ts) | Tipos TypeScript para **respuestas** de API (10 exports) | Sí, para tipar datos retornados por endpoints |
| [`./param-types.ts`](./param-types.ts) | Tipos TypeScript para **parámetros de solicitud** (4 exports) | Sí, para tipar parámetros de función y props de componentes |
| [`./components.md`](./components.md) | Especificación de componentes (15 componentes en 3 funcionalidades) | Sí, para entender la arquitectura de UI y props |
| [`README.md`](./README.md) | **Este documento** — guía de implementación por funcionalidad | Lectura actual |

---

## 🎯 Funcionalidades a Implementar

### Funcionalidad 1 — Filtro de rango de fechas en el dashboard principal

#### Requisito del PM
Véase: [`./pm-brief.md` § Funcionalidad 1](./pm-brief.md#funcionalidad-1--filtro-de-rango-de-fechas-en-el-dashboard-principal)

> Añade dos inputs de fecha en la parte superior del dashboard — una fecha de inicio y una fecha de fin — que filtren todos los datos que se muestran actualmente en la página.

#### Endpoints verificados

| Endpoint | Método | Uso | Parámetros de fecha |
|----------|--------|-----|---|
| `GET /api/metrics` | GET | Usado hoy por `frontend/src/App.tsx` para traer datos del dashboard. | ✅ Acepta `start_date` y `end_date` |
| `GET /api/metrics/alerts` | GET | Obtener alertas de anomalías (Funcionalidad 2). | ✅ Acepta `start_date` y `end_date` |
| `GET /api/metrics/categories/top` | GET | Obtener categorías principales (Funcionalidad 3). | ✅ Acepta `start_date` y `end_date` |
| `GET /api/metrics/facets` | GET | Obtener rango disponible (`min_date`, `max_date`) y catálogo de categorías. | ❌ Sin parámetros de fecha |

**Transformaciones frontend:**
- Ninguna. Los parámetros `start_date` y `end_date` se pasan directamente a la API en formato `YYYY-MM-DD`.

**Cuando ambos parámetros de fecha están vacíos:**
- Cuando `start_date` y `end_date` son ambos `undefined`, **no se envían** query params de fecha al backend.
- El backend devuelve el **historial completo** del dataset sin recorte temporal (desde `min_date` hasta `max_date`).
- Esto aplica a todos los endpoints listados arriba.

#### Tipos de entrada y salida

**Entrada (parámetros):**
- Interfaz: [`DateRangeFilter`](./param-types.ts) (`start_date?: string`, `end_date?: string`)
- **Obligatoria:** Ninguno de los dos parámetros es obligatorio.
- **Valores válidos:** Formato `YYYY-MM-DD` (ej: `"2026-01-15"`).
- **Restricciones:** Ambos campos deben estar dentro del rango `[FacetsResponse.min_date, FacetsResponse.max_date]`.

**Salida (respuestas):**
- Interfaz: [`FacetsResponse`](./api-types.ts) (para obtener rango disponible)
  - `min_date: string` — Fecha más antigua del dataset (ej: `"2025-12-02"`).
  - `max_date: string` — Fecha más reciente del dataset (ej: `"2026-11-27"`).
  - Otros campos (`operation_types`, `business_types`, `categories`) también presentes.

#### Regla de integración con el dashboard existente

**Componente raíz en el dashboard principal:**
El componente `DateRangeFilter` debe integrarse en `App.tsx` (o su contenedor directo). La arquitectura es:
1. **Estado local independiente**: `App.tsx` mantiene `const [dateRange, setDateRange] = useState<DateRangeFilter>({})` (inicialmente vacío → muestra todos los datos).
2. **Paso hacia abajo**: `dateRange` se pasa como prop a `AnomalyAlertsSection`, `DateRangeFilter`, y a cualquier otro componente que lo necesite.
3. **Sin persistencia entre rutas**: Al cambiar a otra página (ej: comparativa B2B vs B2C), el estado local del dashboard NO se conserva. Cada vista mantiene su propio `DateRangeFilter` independiente.

**Endpoints filtrados en la petición:**
Cuando el usuario aplica un filtro (`start_date` y/o `end_date` rellenados), estos parámetros se envían SOLO a:
- `GET /api/metrics` (para actualizar gráficos del dashboard actual)
- `GET /api/metrics/alerts` (para Funcionalidad 2)
- `GET /api/metrics/categories/top` (para Funcionalidad 3)

`GET /api/metrics/facets` **NO recibe** parámetros de fecha (siempre devuelve el rango global del dataset).

#### Regla de alcance
- **Extender:** Componentes en `frontend/src/components/` → crear `DateRangeFilter.tsx` y subcomponentes.
- **Integración:** Conectar con `frontend/src/hooks/` para custom hooks de gestión de estado.
- **Sin modificar:** `backend/` — el backend ya acepta los parámetros; no se requieren cambios.

---

### Funcionalidad 2 — Tabla de alertas de anomalías en el dashboard principal

#### Requisito del PM
Véase: [`./pm-brief.md` § Funcionalidad 2](./pm-brief.md#funcionalidad-2--tabla-de-alertas-de-anomalías-en-el-dashboard-principal)

> Bajo los gráficos existentes, añade una tabla que destaque los períodos en los que el gasto subió de forma inesperada. La tabla tiene cuatro columnas: período, outcome registrado, media móvil de los 3 períodos anteriores e incremento porcentual.

#### Endpoints verificados

| Endpoint | Método | Uso |
|----------|--------|-----|
| `GET /api/metrics/alerts` | GET | Obtener alertas de anomalías con parámetros opcionales `threshold`, `group_by`, `start_date`, `end_date`, `business_type`. |

**Transformaciones frontend:**
- **increase_ratio (campo API → columna UI):** La API devuelve `increase_ratio` como decimal (ej: `0.4685`). El frontend **multiplica por 100** para renderizar como porcentaje: `46.85%`.
- **Formato period (campo API):** Recibido como `YYYY-MM` (ej: `"2026-03"`). Se muestra como-está; sin transformación.
- **Formato outcome_total y baseline_average:** Números reales, formato moneda (ej: `1,234,567.89` con separadores de miles y 2 decimales).

#### Tipos de entrada y salida

**Entrada (parámetros):**
- Interfaz: [`AlertsParams`](./param-types.ts) (extiende `DateRangeFilter`)
  - `start_date?: string` — Formato `YYYY-MM-DD` (opcional).
  - `end_date?: string` — Formato `YYYY-MM-DD` (opcional).
  - `threshold?: number` — Rango **UI: 0.01–1.0**, default `0.3`. **Backend valida solo `minimum: 0`**, frontend debe validar el máximo.
  - `group_by?: 'day' | 'week' | 'month'` — Granularidad de agrupación (default `'month'`).
  - `business_type?: 'B2B' | 'B2C'` — Filtro opcional por línea de negocio.

**Salida (respuesta):**
- Interfaz: [`AlertsResponse`](./api-types.ts) (array de `AlertEntry[]`)
  - `period: string` — Período en formato `YYYY-MM` (ej: `"2026-03"`).
  - `outcome_total: number` — Total de outcome en el período (ej: `88076.9`).
  - `baseline_average: number` — Media móvil de los 3 períodos anteriores (ej: `59977.58`).
  - `increase_ratio: number` — Ratio decimal (ej: `0.4685`). **Multiplicar por 100 en frontend para mostrar `46.85%`.**

#### Casos límite y comportamiento esperado en UI

| Caso | Entrada | Comportamiento esperado | Referencia |
|------|---------|------------------------|----|
| **1. threshold fuera de rango** | `threshold: 0.005` (< 0.01) o `threshold: 2.0` (> 1.0) | Input `type="number"` con atributos `min="0.01" max="1.0"` rechaza valores fuera de rango. Cuando el usuario está escribiendo manualmente, mostrar aviso inline: "⚠️ El umbral debe estar entre 0.01 y 1.0". **Bloquear petición HTTP** hasta que el valor sea válido. NO resetear automáticamente al valor anterior; mantener lo que el usuario escribió para que corrija. | [`./verification.md` § Decisiones § "Validación de `threshold`"](./verification.md#decisiones) |
| **2. Respuesta vacía (sin alertas)** | `GET /api/metrics/alerts?threshold=0.3` → `[]` | Tabla desaparece. En su lugar, mostrar mensaje explícito: "✓ No se detectaron anomalías para el umbral 0.30" (con umbral actual interpolado). El mensaje persiste en pantalla; no simplemente desaparece. | [`./components.md` § Estados Funcionalidad 2 "Vacío"](./components.md#4-estados-5) |
| **3. Períodos sin media móvil (inicio del dataset)** | Dataset comienza 2025-12-02; se solicita `group_by: 'month'`. Enero de 2026 (primer mes completo) no tiene 3 meses previos. | El backend devuelve solo los períodos donde hay 3 períodos previos calculados. Los períodos iniciales **se omiten** de la respuesta. El frontend renderiza solo lo que la API devuelve; no inventa valores. Si no hay datos, muestra el mensaje vacío. | [`./verification.md` § Mis dudas / Funcionalidad 2 / Duda 1](./verification.md#mis-dudas-antes-de-mirar-la-api) (confirmado en API) |
| **4. Formato de montos y porcentajes** | `outcome_total: 88076.9`, `baseline_average: 59977.58`, `increase_ratio: 0.4685` | Montos: usar `formatCurrency()` de `frontend/src/lib/financial-utils.ts` (ej: `$88,077` con 0 decimales). Porcentaje: `(increase_ratio * 100).toFixed(2) + "%"` → `"46.85%"`. Si `increase_ratio` es `NaN` o `Infinity`, mostrar `"0.00%"`. | Especificación unificada (ver decisión 5) |

#### Regla de alcance
- **Extender:** Componentes en `frontend/src/components/` → crear `AnomalyAlertsSection.tsx`, `AnomalyAlertsTable.tsx`, `ThresholdInput.tsx`.
- **Integración:** Conectar con `frontend/src/hooks/` para custom hooks que llamen a `GET /api/metrics/alerts`.
- **Sin modificar:** `backend/` — el backend ya proporciona el endpoint; no se requieren cambios.

---

### Funcionalidad 3 — Vista comparativa B2B vs B2C

#### Requisito del PM
Véase: [`./pm-brief.md` § Funcionalidad 3](./pm-brief.md#funcionalidad-3--vista-comparativa-b2b-vs-b2c)

> Crea una nueva página en el dashboard para comparar el rendimiento de ingresos entre las dos líneas de negocio: B2B y B2C. La vista tiene dos secciones en paralelo. Cada sección muestra una tabla con las 5 categorías de ingreso principales de esa línea de negocio.

#### Endpoints verificados

| Endpoint | Método | Uso |
|----------|--------|-----|
| `GET /api/metrics/facets` | GET | Validar `business_types` (`["B2B", "B2C"]`) y obtener catálogo global de categorías. |
| `GET /api/metrics/categories/top` | GET | Obtener categorías de ingreso por `business_type` (B2B, B2C) con `operation_type=income`. |

**Transformaciones frontend:**
- **Solicitud con limit=20:** Para calcular el `groupTotal` y el porcentaje de cada categoría, solicitar `limit=20` (cubre todas las categorías posibles del dataset). Sumar todos los `total_amount` localmente → `groupTotal`.
- **Extracción del top-5:** De las categorías devueltas (hasta 20), renderizar solo las primeras 5. Las categorías 6–20 se usan solo para calcular el `groupTotal` y se descartan en la UI.
- **Cálculo de porcentaje:** `percentage = (category.total_amount / groupTotal) * 100` (renderizar con 2 decimales, ej: `89.50%`).
- **Gráfico comparativo:** Sumar todos los `total_amount` de B2B → `b2bTotal`. Sumar todos los `total_amount` de B2C → `b2cTotal`. Pasar estos dos valores al gráfico para visualización.

#### Tipos de entrada y salida

**Entrada (parámetros):**
- Interfaz: [`TopCategoriesParams`](./param-types.ts) (extiende `DateRangeFilter`)
  - `start_date?: string` — Formato `YYYY-MM-DD` (opcional).
  - `end_date?: string` — Formato `YYYY-MM-DD` (opcional).
  - `operation_type: 'income'` — Obligatorio para esta funcionalidad (ingresos solo).
  - `business_type: 'B2B' | 'B2C'` — Especificar para cada panel.
  - `limit: 20` — **Siempre usar `limit=20`** para obtener todas las categorías y calcular porcentajes correctamente.

**Salida (respuesta):**
- Interfaz: [`TopCategoriesResponse`](./api-types.ts) (array de `CategoryEntry[]`)
  - `category: string` — Nombre de categoría (ej: `"sales"`, `"others"`).
  - `operation_type: string` — Siempre `"income"` para esta funcionalidad.
  - `total_amount: number` — Total de ingresos en esa categoría (ej: `1132097.38`).

#### Casos límite y comportamiento esperado en UI

| Caso | Entrada | Comportamiento esperado | Referencia |
|------|---------|------------------------|----|
| **1. Menos de 5 categorías con ingresos** | `GET /api/metrics/categories/top?operation_type=income&business_type=B2B&limit=20` → 2 categorías devueltas (B2B en datos reales devuelve solo `["sales", "others"]`) | Renderizar solo las 2 filas disponibles (`slice(0, 5)` del array). No agregar filas vacías. El `groupTotal` se calcula sumando TODOS los elementos del array (en este caso, 2). Los porcentajes se calculan sobre ese total (ej: `sales: 89.50%`, `others: 10.50%`). | Decisión 3 (calculado unificado) |
| **2. Grupo sin ingresos en el rango** | `GET /api/metrics/categories/top?operation_type=income&business_type=B2C&start_date=2026-01-01&end_date=2026-01-01` → `[]` (array vacío) | Panel B2C muestra mensaje vacío: `"No hay categorías de ingreso en este período para B2C"`. Tabla no renderizada. `groupTotal = 0`. Gráfico comparativo renderiza B2C con `b2cTotal = 0` (sigue renderizando, sin caer). | Decisión 3 (gráfico no oculto) |
| **3. Ninguno de los dos grupos tiene ingresos** | Ambas peticiones devuelven `[]` para `business_type=B2B` y `business_type=B2C`. | Ambos paneles muestran sus mensajes vacíos respectivos. Gráfico comparativo: **NO renderiza barras**; en su lugar, muestra el mensaje: `"No hay datos de ingreso para comparar en este período."` Ambos `b2bTotal` y `b2cTotal` son 0. | Decisión 3 (gráfico oculto cuando ambos son 0) |
| **4. Formato de montos y porcentajes** | `total_amount: 1132097.38`, `percentage: 89.50` | Montos: usar `formatCurrency()` de `frontend/src/lib/financial-utils.ts` (ej: `$1,132,097` con 0 decimales). Porcentajes: `percentage.toFixed(2) + "%"` → `"89.50%"`. | Decisión 5 (formato unificado) |
| **5. Nombres de categoría largos** | `category: "very_long_category_name_that_exceeds_width"` | Aplicar truncado visual con CSS (`truncate` / `text-overflow: ellipsis`) y atributo HTML `title` con nombre completo (tooltip al pasar mouse). | Decisión 5 (formato unificado) |

#### Regla de alcance
- **Extender:** Componentes en `frontend/src/components/` → crear `B2BvsCategoryComparison.tsx`, `BusinessTypePanel.tsx`, `TopCategoriesTable.tsx`, `ComparisonChart.tsx`.
- **Nueva página/ruta:** Probablemente una nueva ruta en `frontend/src/pages/` o `frontend/src/routes/`.
- **Integración:** Conectar con `frontend/src/hooks/` para custom hooks que llamen a `GET /api/metrics/facets` y `GET /api/metrics/categories/top`.
- **Sin modificar:** `backend/` — el backend ya proporciona los endpoints; no se requieren cambios.

---

## 🏗️ Reglas de Alcance General

### Qué SÍ modificar

1. **Frontend source files** (`frontend/src/`):
   - `components/` — Nuevos componentes para las 3 funcionalidades.
   - `hooks/` — Custom hooks para data fetching y state management.
   - `pages/` o `routes/` — Nueva página para Funcionalidad 3.
   - `types/` o integración con tipos en `frontend/specs/`.
   - `styles/`, `utils/`, `constants/` — Según necesario.

2. **Frontend specs** (`frontend/specs/`):
   - Estos archivos son la fuente de verdad; solo lectura durante implementación.
   - Si encuentras una inconsistencia, documenta en un issue; no modifiques sin confirmación.

### Qué NO modificar

1. **Backend** (`backend/`):
   - **NO cambiar endpoints, parámetros o respuestas.**
   - El contrato de API está verificado en [`./verification.md`](./verification.md); se asume estable.
   - Si encuentras que el backend no cumple con la especificación, escala al equipo de backend; no improvises workarounds complejos en frontend.

2. **Archivos de configuración global** (`frontend/tsconfig.json`, `frontend/package.json`, etc.):
   - Solo modifica si es estrictamente necesario (ej: agregar dependencia de UI si el equipo lo aprueba).

---

## 🧭 Cómo navegar esta especificación

### Si necesitas entender...

| Pregunta | Ir a |
|----------|------|
| ¿Cuál es el requisito exacto del PM? | [`pm-brief.md`](./pm-brief.md) |
| ¿Qué parámetros aceptan los endpoints? | [`verification.md`](./verification.md) § "Afirmaciones verificadas" O directamente [`param-types.ts`](./param-types.ts) |
| ¿Qué devuelven los endpoints? | [`api-types.ts`](./api-types.ts) |
| ¿Cómo se estructuran los componentes? | [`components.md`](./components.md) § "Componentes" |
| ¿Cuáles son las props de un componente? | [`components.md`](./components.md) § "Props de cada componente" |
| ¿Qué casos límite debo manejar? | [`README.md`](./README.md) (este documento) § "Casos límite" para tu funcionalidad |
| ¿Cuál es la decisión arquitectónica detrás de X? | [`verification.md`](./verification.md) § "Decisiones" |
| ¿Qué no debo modificar? | [`README.md`](./README.md) § "Reglas de Alcance General" |

---

## ✅ Checklist de Entrada (antes de comenzar a implementar)

- [ ] Leí [`pm-brief.md`](./pm-brief.md) y entiendo los 3 requisitos.
- [ ] Leí [`verification.md`](./verification.md) y conozco las 8 decisiones arquitectónicas.
- [ ] Leí [`api-types.ts`](./api-types.ts) y [`param-types.ts`](./param-types.ts); entiendo los tipos.
- [ ] Leí [`components.md`](./components.md) y conozco la estructura de componentes para mi funcionalidad.
- [ ] Revisé los 3+ casos límite de mi funcionalidad en esta sección de README.md.
- [ ] Entiendo qué archivos modificar (frontend/src/) y cuáles no (backend/,  specs/).
- [ ] Si algo no está claro, verifiqué que no esté documentado en estos 5 archivos antes de hacer preguntas.

---

## 📞 Contacto y escalado

Si encuentras:
- **Inconsistencia entre PM y API:** Referencia [`verification.md`](./verification.md) § "Decisiones"; todas las decisiones están documentadas.
- **Endpoint no cumple contrato:** Escala al equipo de backend; NO improvises en frontend.
- **Ambigüedad en componentes:** Referencia [`components.md`](./components.md) § "Decisiones aplicadas" y el archivo de verificación.
- **Tipos insuficientes:** Los 10 tipos de API + 4 interfaces de parámetros cubren todo; documenta qué falta.

**No hagas preguntas que ya estén respondidas en estos documentos.**

---

## 🔧 Decisiones Resueltas (Versión 2)

A continuación se resumen las **15 ambigüedades** originales y cómo han sido resueltas en esta revisión:

| # | Pregunta Original | Decisión Tomada | Referencia |
|---|---|---|---|
| 1–2 | Integración Func1–2 + State management | `DateRangeFilter` es componente controlado. Cada vista raíz mantiene estado local independiente sin persistencia entre navegación. | [Decisión 1 Funcionalidad 1](#5-decisiones-aplicadas) |
| 3 | Cálculo de `groupTotal` y validación | Sumar TODOS los elementos (incluyendo 6–20), no solo top-5. Si `groupTotal === 0`, mostrar `"0.00%"`. | [Decisión 2 Funcionalidad 3](#5-decisiones-aplicadas-2) |
| 4 | Validación de threshold | Bloquear petición si fuera de `[0.01, 1.0]`. NO resetear automáticamente; mantener lo que el usuario escribió. | [Decisión 1 Funcionalidad 2](#5-decisiones-aplicadas-1) |
| 5 | Formato de moneda | Usar `formatCurrency()` de `frontend/src/lib/financial-utils.ts` (USD, 0 decimales). | [Decisión 6 Funcionalidad 2](#5-decisiones-aplicadas-1) |
| 6 | Redundancia de `/facets` | Consultar `GET /api/metrics/facets` en `B2BvsCategoryComparison` para obtener `business_types` dinámicamente. | [Decisión 1 Funcionalidad 3](#5-decisiones-aplicadas-2) |
| 7 | Indicador visual filtro parcial | Mostrar badge: `"Filtrando desde YYYY-MM-DD"` o `"Filtrando hasta YYYY-MM-DD"`. Rango disponible siempre global. | [Decisión 2 Funcionalidad 1](#5-decisiones-aplicadas) |
| 8 | Renderizado `%` | `(increaseRatio * 100).toFixed(2) + "%"`. Guardar contra `NaN`/`Infinity` → `"0.00%"`. | [Decisión 2 Funcionalidad 2](#5-decisiones-aplicadas-1) |
| 9 | Endpoints faltantes | Listar todos los endpoints reales del dashboard. `GET /api/metrics` es el único usado hoy en `App.tsx`. | [Endpoints verificados en Funcionalidad 1](#endpoints-verificados) |
| 10 | Suma para gráfico (top-5 vs todos) | Sumar TODOS los 20 categorías para `b2bTotal` y `b2cTotal`. Tabla renderiza solo `slice(0, 5)`. | [Decisión 3 Funcionalidad 3](#5-decisiones-aplicadas-2) |
| 11 | Responsabilidad tabla vacía | `AnomalyAlertsSection` gestiona `hasValidationError`. `AnomalyAlertsTable` renderiza automáticamente `EmptyStateMessage` si `alerts.length === 0`. | [Decisión 4 Funcionalidad 2](#5-decisiones-aplicadas-1) |
| 12 | Params vacíos en API | Cuando ambos `start_date` y `end_date` son `undefined`, NO se envían query params. Backend devuelve historial completo. | [Regla de integración Funcionalidad 1](#regla-de-integración-con-el-dashboard-existente) |
| 13 | Interpolación mensajes vacíos | Usar exactamente: `"No hay categorías de ingreso en este período para {businessType}"`. | [Decisión 5 Funcionalidad 3](#5-decisiones-aplicadas-2) |
| 14 | UX gráfico vacío (ambos totales 0) | Ocultar gráfico, mostrar solo mensaje: `"No hay datos de ingreso para comparar en este período."` | [Decisión 3 Funcionalidad 3](#5-decisiones-aplicadas-2) |
| 15 | Truncado de texto | CSS `truncate` + atributo `title` con nombre completo. | [Decisión 5 Funcionalidad 3](#5-decisiones-aplicadas-2) |

---

Última actualización: 2026-12-05 (revisión v2 con decisiones resueltas)  
Especificación verificada contra: `GET /openapi.json` del backend (seed=42)  
Estado: ✅ **Completa, sin ambigüedades, lista para implementación**
