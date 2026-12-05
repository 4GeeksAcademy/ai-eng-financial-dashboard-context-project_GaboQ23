# Especificación de Componentes

## Funcionalidad 1 — Filtro de rango de fechas en el dashboard principal

### 1. Propósito
Permitir que el usuario filtre todos los datos del dashboard principal seleccionando un rango de fechas opcional (inicio y fin) que se aplique a todas las visualizaciones activas.

### 2. Componentes
```
DateRangeFilter
├── DateInputStart
└── DateInputEnd
└── AvailableDateRangeDisplay
```

**Jerarquía de composición:**
- **DateRangeFilter** (componente raíz): orquesta el filtro completo, recibe `FacetsResponse` para mostrar el rango válido disponible, valida que `start_date ≤ end_date` antes de enviar a la API.
- **DateInputStart**: input HTML `type="date"` para la fecha de inicio; vinculado a `DateRangeFilter.start_date`.
- **DateInputEnd**: input HTML `type="date"` para la fecha de fin; vinculado a `DateRangeFilter.end_date`.
- **AvailableDateRangeDisplay**: muestra el rango válido disponible como texto cerca de los inputs (formato: "Rango disponible: 2025-12-02 a 2026-11-27").

### 3. Props de cada componente

#### DateRangeFilter

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `facetsData` | `FacetsResponse` | Sí | Datos de rango disponible (`min_date`, `max_date`) obtenidos de `GET /api/metrics/facets`. |
| `onFilterChange` | `(filter: DateRangeFilter) => void` | Sí | Callback ejecutado cuando el usuario cambia `start_date` o `end_date`. |
| `initialFilter` | `DateRangeFilter` | No | Valor inicial del filtro (ambos campos opcionales). Si omitido, ambos inputs comienzan vacíos. |
| `isLoading` | `boolean` | No | Si `true`, deshabilita inputs mientras se cargan datos de dependencias. |

#### DateInputStart

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `value` | `string \| undefined` | Sí | Valor de la fecha de inicio en formato YYYY-MM-DD (ej: "2026-01-01"). Si undefined, input está vacío. |
| `onChange` | `(value: string \| undefined) => void` | Sí | Callback cuando el usuario escribe o limpia el input. |
| `minDate` | `string` | Sí | Fecha mínima válida (desde `FacetsResponse.min_date`); bloquea fechas anteriores. |
| `maxDate` | `string` | Sí | Fecha máxima válida (desde `FacetsResponse.max_date`); bloquea fechas posteriores. |
| `disabled` | `boolean` | No | Si `true`, input se deshabilita (ej: durante carga de datos). |
| `hasValidationError` | `boolean` | No | Si `true`, muestra aviso de que `start_date > end_date`. |

#### DateInputEnd

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `value` | `string \| undefined` | Sí | Valor de la fecha de fin en formato YYYY-MM-DD (ej: "2026-01-31"). Si undefined, input está vacío. |
| `onChange` | `(value: string \| undefined) => void` | Sí | Callback cuando el usuario escribe o limpia el input. |
| `minDate` | `string` | Sí | Fecha mínima válida (desde `FacetsResponse.min_date`); bloquea fechas anteriores. |
| `maxDate` | `string` | Sí | Fecha máxima válida (desde `FacetsResponse.max_date`); bloquea fechas posteriores. |
| `disabled` | `boolean` | No | Si `true`, input se deshabilita (ej: durante carga de datos). |
| `hasValidationError` | `boolean` | No | Si `true`, muestra aviso de que `start_date > end_date`. |

#### AvailableDateRangeDisplay

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `minDate` | `string` | Sí | Fecha mínima disponible en el dataset (`FacetsResponse.min_date`), formato YYYY-MM-DD. |
| `maxDate` | `string` | Sí | Fecha máxima disponible en el dataset (`FacetsResponse.max_date`), formato YYYY-MM-DD. |

### 4. Estados

| Estado | Lo que ve el usuario |
|--------|---------------------|
| **Cargando** | Inputs deshabilitados, placeholder indica "Cargando rango disponible..."; el texto del rango disponible muestra "—" o está ausente. |
| **Vacío** | Ambos inputs sin valor (vacíos); texto de rango disponible muestra: "Rango disponible: 2025-12-02 a 2026-11-27" (rango global del dataset). |
| **Error** | Si `start_date > end_date`, ambos inputs se rodean de borde rojo/naranja y aparece un aviso en texto: "⚠️ La fecha de inicio no puede ser posterior a la fecha de fin. Corrige antes de filtrar." Los inputs siguen habilitados para edición. Las peticiones HTTP a otros endpoints se bloquean hasta que se corrija. |
| **Dato parcial o inválido** | Si solo se llena `start_date` (ej: "2026-01-01") y `end_date` está vacío: inputs normales, filtro abierto por el extremo superior (muestra datos "desde 2026-01-01 en adelante"). Si solo se llena `end_date` (ej: "2026-01-31") y `start_date` está vacío: inputs normales, filtro abierto por el extremo inferior (muestra datos "hasta 2026-01-31 hacia atrás"). |

### 5. Decisiones aplicadas
- **Decision 1 (Una sola fecha rellena):** Cuando solo `start_date` está presente, el filtro actúa como "desde esta fecha adelante"; cuando solo `end_date` está presente, actúa como "hasta esta fecha atrás". Ambos extremos siempre permanecen abiertos si su input correspondiente está vacío.
  - *Referencia:* `verification.md` / Decisiones / "Una sola fecha rellena (`start_date` o `end_date`)"

- **Decision 2 (Validación start_date > end_date):** Si el usuario introduce `start_date > end_date`, el componente muestra un aviso visual en pantalla (texto de error rojo, borde destacado) y bloquea cualquier petición HTTP hasta que corrija el rango.
  - *Referencia:* `verification.md` / Decisiones / "Fecha de inicio mayor que fecha de fin"

- **Decision 3 (Rango independiente entre vistas):** Este componente se reutiliza tanto en el Dashboard principal como en la Vista comparativa B2B vs B2C. Cada vista mantiene su propio estado de `DateRangeFilter` independiente; cambiar el filtro en una vista no afecta a la otra.
  - *Referencia:* `verification.md` / Decisiones / "Rango de fechas entre vistas"

- **Decision 4 (Rango disponible):** El rango válido (`min_date` y `max_date`) se obtiene de `GET /api/metrics/facets` y se muestra como referencia estática cerca de los inputs. No se recalcula dinámicamente cuando se aplican otros filtros (ej: cambiar categoría).
  - *Referencia:* `verification.md` / Mis dudas / Funcionalidad 1 / Duda 2 (sin acción, confirmado en API)

---

## Funcionalidad 2 — Tabla de alertas de anomalías en el dashboard principal

### 1. Propósito
Mostrar en una tabla los períodos en los que el gasto subió inesperadamente, permitiendo al usuario configurar el umbral de alerta y respetando el rango de fechas activo del Funcionalidad 1.

### 2. Componentes
```
AnomalyAlertsSection
├── ThresholdInput
├── AnomalyAlertsTable
│   └── AlertTableRow (repetido por cada alerta)
└── EmptyStateMessage
```

**Jerarquía de composición:**
- **AnomalyAlertsSection** (componente raíz): orquesta la tabla y el control de umbral, gestiona estado de carga y errores, integra el filtro de fechas de Funcionalidad 1.
- **ThresholdInput**: input HTML `type="number"` para seleccionar el umbral de anomalía; valida el rango `0.01–1.0` en frontend.
- **AnomalyAlertsTable**: tabla con 4 columnas (período, outcome, media móvil, incremento %); renderiza filas de alertas o muestra `EmptyStateMessage` si no hay coincidencias.
- **AlertTableRow**: una fila de la tabla con los datos de una alerta individual (período, `outcome_total`, `baseline_average`, `increase_ratio` formateado como porcentaje).
- **EmptyStateMessage**: mensaje explícito mostrado cuando no hay alertas para el umbral y rango de fechas actuales.

### 3. Props de cada componente

#### AnomalyAlertsSection

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `alertsData` | `AlertsResponse` | Sí | Array de alertas obtenidas de `GET /api/metrics/alerts` (tipo `AlertEntry[]`). Puede estar vacío. |
| `dateRange` | `DateRangeFilter` | Sí | Filtro de fechas activo (desde Funcionalidad 1): `{ start_date?: string, end_date?: string }`. La tabla debe filtrar o respetar este rango en sus datos mostrados. |
| `onThresholdChange` | `(threshold: number) => void` | Sí | Callback ejecutado cuando el usuario cambia el umbral en `ThresholdInput`. Dispara una nueva petición a `GET /api/metrics/alerts?threshold=X`. |
| `currentThreshold` | `number` | Sí | Valor actual del umbral (0.01–1.0, por defecto 0.3). |
| `isLoading` | `boolean` | No | Si `true`, tabla muestra esqueleto de carga o estado "Cargando alertas..." |
| `error` | `string \| null` | No | Si hay error en la petición, se muestra mensaje de error en lugar de la tabla. |

#### ThresholdInput

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `value` | `number` | Sí | Valor actual del umbral (ej: 0.3, 0.5, 1.0). |
| `onChange` | `(value: number) => void` | Sí | Callback cuando el usuario modifica el valor. Se ejecuta solo si el nuevo valor está en el rango `0.01–1.0`. |
| `disabled` | `boolean` | No | Si `true`, input se deshabilita (ej: durante carga de alertas). |
| `hasValidationError` | `boolean` | No | Si `true`, muestra aviso de que el valor está fuera del rango permitido. |

#### AnomalyAlertsTable

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `alerts` | `AlertEntry[]` | Sí | Array de alertas a renderizar (tipo `AlertEntry[]` de `api-types.ts`). Puede estar vacío. |
| `isLoading` | `boolean` | No | Si `true`, muestra estado de carga en lugar de filas de datos. |
| `emptyMessage` | `string` | No | Mensaje personalizado para el estado vacío. Si no se proporciona, usa default: "No se detectaron anomalías para el umbral 0.30" (con umbral actual interpolado). |
| `dateRange` | `DateRangeFilter` | No | Rango de fechas activo; usado solo para logging/contexto en el mensaje vacío. |

#### AlertTableRow

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `period` | `string` | Sí | Período de la alerta en formato YYYY-MM (ej: "2026-03"). Campo `AlertEntry.period`. |
| `outcomeTotal` | `number` | Sí | Total de outcome (gasto) en el período, tipo número real (ej: 88076.9). Campo `AlertEntry.outcome_total`. |
| `baselineAverage` | `number` | Sí | Media móvil de los 3 períodos anteriores, tipo número real (ej: 59977.58). Campo `AlertEntry.baseline_average`. |
| `increaseRatio` | `number` | Sí | Ratio decimal del incremento (ej: 0.4685). Campo `AlertEntry.increase_ratio`. El componente debe multiplicar por 100 y renderizar como porcentaje con 2 decimales: "46.85%". |

#### EmptyStateMessage

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `threshold` | `number` | Sí | Umbral actual de alerta (ej: 0.3) usado para personalizar el mensaje. |
| `dateRange` | `DateRangeFilter` | No | Rango de fechas activo (opcional, usado para contexto en el mensaje). |

### 4. Estados

| Estado | Lo que ve el usuario |
|--------|---------------------|
| **Cargando** | Input de umbral deshabilitado; tabla muestra esqueleto de carga (ej: 3 filas grises sin contenido) o texto "Cargando alertas...". |
| **Vacío** | Input de umbral habilitado; tabla ausente, en su lugar aparece un mensaje explícito: "✓ No se detectaron anomalías para el umbral 0.30" (con el valor actual interpolado). El mensaje persiste en pantalla sin desaparecer. |
| **Error** | Input de umbral deshabilitado; tabla reemplazada con mensaje de error rojo: "❌ Error al cargar alertas. Por favor, intenta de nuevo." (o detalle específico del error si está disponible). |
| **Dato parcial o inválido** | Si el threshold está fuera del rango `0.01–1.0` (ej: 0.005 o 2.0), el input muestra borde rojo/naranja y aviso: "⚠️ El umbral debe estar entre 0.01 y 1.0. Valor por defecto: 0.3". Se bloquea la petición HTTP hasta que se corrija (si el usuario escribió un valor inválido manualmente o si viene de un estado anterior corrompido). |

### 5. Decisiones aplicadas
- **Decision 1 (Validación de threshold 0.01–1.0):** El backend valida solo `minimum: 0` sin máximo; el frontend valida el rango completo `0.01–1.0` usando atributos HTML (`min="0.01" max="1.0"`) y validación en JavaScript. Los envíos con valores fuera del rango se bloquean. El valor por defecto es `0.3`.
  - *Referencia:* `verification.md` / Decisiones / "Validación de `threshold` (0.01–1.0)"

- **Decision 2 (Formato increase_ratio como porcentaje):** La API devuelve `increase_ratio` como decimal (ej: 0.4685). El frontend multiplica por 100 y renderiza con 2 decimales en la columna de incremento (ej: "46.85%").
  - *Referencia:* `verification.md` / Decisiones / "Formato de `increase_ratio` en Alertas"

- **Decision 3 (Mensaje explícito para estado vacío):** Cuando no hay alertas para el umbral actual, la tabla desaparece y en su lugar aparece un mensaje explícito: "✓ No se detectaron anomalías para el umbral X" (interpolando el umbral actual). Este mensaje no desaparece; persiste como feedback visual claro.
  - *Referencia:* `pm-brief.md` / Funcionalidad 2 / "Si no se detectan anomalías... la tabla debe mostrar un mensaje explícito de estado vacío"

- **Decision 4 (Respeta el rango de fechas de Funcionalidad 1):** La tabla recibe `dateRange` (inicio/fin opcionales). Las alertas mostradas están filtradas por este rango (ya filtra la API a través de `start_date` y `end_date` en `AlertsParams`). El componente no renderiza alertas fuera del rango.
  - *Referencia:* `pm-brief.md` / Funcionalidad 2 / "La tabla también debe respetar el rango de fechas establecido en la Funcionalidad 1 si está activo"

---

## Funcionalidad 3 — Vista comparativa B2B vs B2C

### 1. Propósito
Mostrar en dos paneles paralelos las 5 categorías de ingreso principales de B2B y B2C, con sus totales y porcentajes, y un gráfico comparativo debajo que contraste los ingresos totales de ambas líneas de negocio.

### 2. Componentes
```
B2BvsCategoryComparison
├── DateRangeFilter (reutilizado, estado independiente)
├── ComparisonContent
│   ├── BusinessTypePanel
│   │   ├── PanelHeader
│   │   ├── TopCategoriesTable
│   │   │   └── CategoryTableRow (repetido x5)
│   │   └── PanelEmptyState
│   ├── BusinessTypePanel (segundo panel, B2C)
│   │   └── (misma estructura que el panel B2B)
│   └── ComparisonChart
│       ├── ChartTitle
│       └── ChartVisualization
└── LoadingState (si datos en carga)
```

**Jerarquía de composición:**
- **B2BvsCategoryComparison** (componente raíz): orquesta el layout de dos paneles y gráfico, maneja estado de carga general, integra `DateRangeFilter` independiente (reutiliza componente de Funcionalidad 1 pero con estado separado).
- **ComparisonContent**: contenedor que divide el espacio en dos secciones (B2B y B2C) lado a lado, más el gráfico inferior.
- **BusinessTypePanel** (×2, uno por B2B y otro por B2C): panel individual que contiene la tabla de top 5 y estado vacío.
- **PanelHeader**: encabezado del panel ("B2B" o "B2C") con icono o distinción visual.
- **TopCategoriesTable**: tabla con 3 columnas (categoría, total ingresos, % del grupo); renderiza máx 5 filas (top 5) o muestra `PanelEmptyState`.
- **CategoryTableRow**: una fila con `category`, `total_amount` formateado, y `percentage` calculado (total_category / total_grupo × 100).
- **PanelEmptyState**: mensaje cuando el panel B2B o B2C no tiene categorías de ingreso (tabla vacía para ese segment).
- **ComparisonChart**: gráfico visual (ej: barras u otro tipo) que muestra los dos puntos de dato: "Total B2B" y "Total B2C" (sumas calculadas en frontend).
- **ChartTitle**: encabezado del gráfico (ej: "Comparativa de Ingresos Totales: B2B vs B2C").
- **ChartVisualization**: visualización gráfica del gráfico (elemento SVG, canvas, o librería de gráficos).

### 3. Props de cada componente

#### B2BvsCategoryComparison

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `facetsData` | `FacetsResponse` | Sí | Datos de rango disponible y categorías (desde `GET /api/metrics/facets`). |
| `b2bCategoriesData` | `TopCategoriesResponse` | Sí | Array de categorías de ingreso para B2B (obtenidas con `operation_type=income&business_type=B2B&limit=20`). |
| `b2cCategoriesData` | `TopCategoriesResponse` | Sí | Array de categorías de ingreso para B2C (obtenidas con `operation_type=income&business_type=B2C&limit=20`). |
| `dateRange` | `DateRangeFilter` | Sí | Rango de fechas independiente de esta vista. |
| `onDateRangeChange` | `(range: DateRangeFilter) => void` | Sí | Callback cuando se cambia el filtro de fechas. |
| `isLoading` | `boolean` | No | Si `true`, muestra estado de carga en ambos paneles y el gráfico. |
| `error` | `string \| null` | No | Si hay error, muestra mensaje en lugar de contenido. |

#### ComparisonContent

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `b2bPanel` | `React.ReactNode` | Sí | Panel de B2B renderizado (BusinessTypePanel). |
| `b2cPanel` | `React.ReactNode` | Sí | Panel de B2C renderizado (BusinessTypePanel). |
| `comparisonChart` | `React.ReactNode` | Sí | Gráfico comparativo renderizado (ComparisonChart). |

#### BusinessTypePanel

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `businessType` | `BusinessType` | Sí | "B2B" o "B2C" (tipo de dato del enum). |
| `categoriesData` | `TopCategoriesResponse` | Sí | Array de categorías de ingreso (resultado de `limit=20`). Puede estar vacío. |
| `topN` | `number` | No | Número de filas a mostrar (máx 5 para renderizar como top-5, aunque el array tenga más). Default: 5. |

#### TopCategoriesTable

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `categories` | `TopCategoriesResponse` | Sí | Array de categorías (tipo `CategoryEntry[]` de `api-types.ts`). Puede estar vacío. |
| `topN` | `number` | Sí | Número máximo de filas a renderizar (ej: 5 para top-5). |
| `groupTotal` | `number` | Sí | Total acumulado de ingresos del grupo (suma de `total_amount` de todas las categorías en el array, NO solo top-N). Usado para calcular porcentajes. |
| `isLoading` | `boolean` | No | Si `true`, muestra esqueleto de carga. |

#### CategoryTableRow

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `category` | `Category` | Sí | Nombre de la categoría (ej: "sales", "others"). Campo `CategoryEntry.category`. |
| `totalAmount` | `number` | Sí | Total de ingresos para esta categoría, tipo número real (ej: 1132097.38). Campo `CategoryEntry.total_amount`. |
| `percentage` | `number` | Sí | Porcentaje sobre el total del grupo, calculado como `(totalAmount / groupTotal) * 100` (ej: 89.5). Renderizar con 2 decimales: "89.50%". |

#### PanelHeader

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `businessType` | `BusinessType` | Sí | "B2B" o "B2C". |

#### PanelEmptyState

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `businessType` | `BusinessType` | Sí | "B2B" o "B2C" (usado para personalizar el mensaje). |

#### ComparisonChart

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `b2bTotal` | `number` | Sí | Suma total de ingresos para B2B (suma de `total_amount` de todas las categorías en `b2bCategoriesData`). |
| `b2cTotal` | `number` | Sí | Suma total de ingresos para B2C (suma de `total_amount` de todas las categorías en `b2cCategoriesData`). |
| `dateRange` | `DateRangeFilter` | No | Rango de fechas activo (opcional, usado para contexto/anotación del gráfico). |

#### ChartTitle

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `title` | `string` | No | Encabezado del gráfico (default: "Comparativa de Ingresos Totales: B2B vs B2C"). |

#### ChartVisualization

| Nombre | Tipo | Obligatoria | Descripción |
|--------|------|-------------|-------------|
| `b2bTotal` | `number` | Sí | Total B2B a visualizar. |
| `b2cTotal` | `number` | Sí | Total B2C a visualizar. |
| `height` | `number` | No | Altura del gráfico en píxeles (default: 300). |

### 4. Estados

| Estado | Lo que ve el usuario |
|--------|---------------------|
| **Cargando** | Ambos paneles (B2B y B2C) muestran esqueletos de carga (3-5 filas grises sin contenido); el filtro de fechas está deshabilitado; el gráfico muestra un placeholder de carga. |
| **Vacío (un panel)** | Panel B2B tiene datos, panel B2C está vacío: B2B renderiza su tabla de top-5 normalmente; B2C muestra `PanelEmptyState` con mensaje: "No hay categorías de ingreso en este período para B2C" (personalizado con business type). El gráfico renderiza ambos totales (B2B con valor, B2C con 0 o ausente según lógica). |
| **Vacío (ambos paneles)** | Ambos paneles vacíos: ambos muestran `PanelEmptyState` para su business type. El gráfico muestra ambas barras en 0 o muestra un mensaje: "No hay datos de ingreso para comparar en este período." |
| **Error** | Mensaje de error rojo reemplaza todo el contenido: "❌ Error al cargar datos comparativos. Por favor, intenta de nuevo." (o detalle específico). |
| **Dato parcial o inválido** | Si uno de los paneles tiene datos parciales (ej: solo 2 de 5 categorías disponibles), renderiza las 2 filas que hay más el mensaje "Se muestran 2 de 5 categorías disponibles"; el gráfico calcula el total con los datos disponibles (parciales). Si el rango de fechas es muy restrictivo (ej: solo 1 día dentro de un período mensual agregado), el gráfico muestra valores bajos pero válidos. |

### 5. Decisiones aplicadas
- **Decision 1 (Categorías por línea de negocio):** El componente usa `GET /api/metrics/facets` para validar que `business_types` contiene `["B2B", "B2C"]` y para obtener el catálogo global de categorías. Luego llama a `GET /api/metrics/categories/top?operation_type=income&business_type=B2B` y `...&business_type=B2C` (con `limit=20`) para obtener las categorías reales de ingreso de cada grupo.
  - *Referencia:* `verification.md` / Decisiones / "Categorías por línea de negocio (B2B vs B2C)"

- **Decision 2 (Cálculo del total y porcentaje del top-5):** Puesto que `/api/metrics/categories/top` devuelve solo el top-N sin el total acumulado del grupo, el frontend solicita `limit=20` para obtener todas las categorías posibles, suma sus `total_amount` para calcular el `groupTotal`, y luego renderiza solo las primeras 5 (top-5) con sus porcentajes calculados como `(total_amount / groupTotal) * 100`.
  - *Referencia:* `verification.md` / Decisiones / "Cálculo del total de ingresos del grupo y porcentaje del Top 5"

- **Decision 3 (Datos del gráfico comparativo):** El gráfico inferior construye sus dos puntos de dato sumando todos los `total_amount` de cada grupo (B2B y B2C, obtenidos del mismo `limit=20` respetando el rango de fechas activo). Cada punto representa "Total Ingresos B2B" vs "Total Ingresos B2C" aplicando los filtros `start_date` y `end_date` del componente.
  - *Referencia:* `verification.md` / Decisiones / "Datos del gráfico comparativo B2B vs B2C"

- **Decision 4 (Rango independiente):** El filtro de fechas de esta vista (`DateRangeFilter`) es completamente independiente del filtro de Funcionalidad 1. Cambiar el rango aquí no afecta al Dashboard principal y viceversa. Se reutiliza el mismo componente `DateRangeFilter` pero con estado separado.
  - *Referencia:* `verification.md` / Decisiones / "Rango de fechas entre vistas"
