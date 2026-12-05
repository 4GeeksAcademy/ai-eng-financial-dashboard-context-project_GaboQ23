# Verificación

## Mis dudas antes de mirar la API
- Funcionalidad 1:
  - Duda 1: ¿El filtro de rango de fechas debe persistir en el estado de la app cuando se navegue entre diferentes secciones del dashboard, o solo se aplica temporalmente a la vista actual?
  - Duda 2: ¿El endpoint `/api/metrics/facets` retorna siempre el mismo rango de fechas (min_date y max_date del dataset completo) o debe recalcular ese rango cuando se aplican otros filtros (categoría, tipo de operación)?

- Funcionalidad 2:
  - Duda 1: ¿La "media móvil de los 3 períodos anteriores" se calcula sobre la misma granularidad que la tabla (ej: si muestra alertas por mes, usa promedio de 3 meses previos), o siempre usa una granularidad fija predeterminada?
  - Duda 2: ¿El endpoint `/api/metrics/alerts` retorna alertas para el rango de fechas completo, o debería aceptar parámetros `start_date` y `end_date` para respetar el filtro de Funcionalidad 1?

- Funcionalidad 3:
  - Duda 1: ¿El endpoint `/api/metrics/categories/top?operation_type=income&limit=5` está implementado en el backend o solo existe `/api/metrics/top-categories` con una estructura diferente?
  - Duda 2: ¿La comparativa B2B vs B2C debe mostrar únicamente datos de ingreso (`operation_type=income`) o también incluir y comparar el outcome para calcular profit por línea de negocio?

## Afirmaciones verificadas

### GET /api/metrics/facets
| Parámetro/Campo | Tipo | Obligatorio | Valores válidos | Fuente | Estado |
|---|---|---|---|---|---|
| **Request** | | | | | |
| (sin parámetros) | - | - | - | openapi.json | ✅ |
| **Response** | | | | | |
| operation_types | string[] | ✅ | ["income", "outcome"] | openapi.json + respuesta real | ✅ |
| business_types | string[] | ✅ | ["B2B", "B2C"] | openapi.json + respuesta real | ✅ |
| categories | string[] | ✅ | ["administrative", "operational", "others", "sales", "suppliers"] | openapi.json + respuesta real | ✅ |
| min_date | string (date) | ✅ | YYYY-MM-DD | openapi.json + respuesta real: "2025-12-02" | ✅ |
| max_date | string (date) | ✅ | YYYY-MM-DD | openapi.json + respuesta real: "2026-11-27" | ✅ |

### GET /api/metrics/alerts
| Parámetro/Campo | Tipo | Obligatorio | Valores válidos | Fuente | Estado |
|---|---|---|---|---|---|
| **Request** | | | | | |
| threshold | number | ❌ | ≥ 0 (default 0.3) | openapi.json (minimum: 0, no maximum) | ✅ |
| group_by | enum | ❌ | "day", "week", "month" (default "month") | openapi.json | ✅ |
| start_date | string (date) | ❌ | YYYY-MM-DD | openapi.json + prueba real: funciona | ✅ |
| end_date | string (date) | ❌ | YYYY-MM-DD | openapi.json + prueba real: funciona | ✅ |
| business_type | enum | ❌ | "B2B", "B2C" | openapi.json | ✅ |
| **Response** | | | | | |
| period | string | ✅ | YYYY-MM formato | respuesta real: "2026-03" | ✅ |
| outcome_total | number | ✅ | real (≥ 0) | respuesta real: 88076.9 | ✅ |
| baseline_average | number | ✅ | real (≥ 0) | respuesta real: 59977.58 | ✅ |
| increase_ratio | number | ✅ | real (≥ 0) | respuesta real: 0.4685 | ✅ |

### GET /api/metrics/categories/top
| Parámetro/Campo | Tipo | Obligatorio | Valores válidos | Fuente | Estado |
|---|---|---|---|---|---|
| **Request** | | | | | |
| operation_type | enum | ❌ | "income", "outcome" (default "outcome") | openapi.json | ✅ |
| limit | integer | ❌ | 1-20 (default 5) | openapi.json | ✅ |
| start_date | string (date) | ❌ | YYYY-MM-DD | openapi.json | ✅ |
| end_date | string (date) | ❌ | YYYY-MM-DD | openapi.json | ✅ |
| business_type | enum | ❌ | "B2B", "B2C" | openapi.json + prueba real: funciona | ✅ |
| **Response** | | | | | |
| category | string | ✅ | enum categoria | respuesta real: "sales", "others" | ✅ |
| operation_type | string | ✅ | "income", "outcome" | respuesta real: "income" | ✅ |
| total_amount | number | ✅ | real (> 0) | respuesta real: 1132097.38, 126049.49 | ✅ |

### GET /api/metrics
| Parámetro/Campo | Tipo | Obligatorio | Valores válidos | Fuente | Estado |
|---|---|---|---|---|---|
| **Request** | | | | | |
| start_date | string (date) | ❌ | YYYY-MM-DD | openapi.json + prueba real: funciona | ✅ |
| end_date | string (date) | ❌ | YYYY-MM-DD | openapi.json + prueba real: funciona | ✅ |
| category | enum | ❌ | ["suppliers", "sales", "operational", "administrative", "others"] | openapi.json | ✅ |
| operation_type | enum | ❌ | "income", "outcome" | openapi.json | ✅ |
| **Response** | | | | | |
| create_date | string (date) | ✅ | YYYY-MM-DD | respuesta real: "2025-12-02" | ✅ |
| amount | number | ✅ | real (> 0) | respuesta real: 6001.75 | ✅ |
| operation_type | string | ✅ | "income", "outcome" | respuesta real | ✅ |
| category | string | ✅ | enum categoria | respuesta real: "sales" | ✅ |
| business_type | string | ✅ | "B2B", "B2C" | respuesta real | ✅ |

## Decisiones
| Duda | Decisión | Confirmado por |
|---|---|---|
| Una sola fecha rellena (`start_date` o `end_date`) | Filtro abierto por el extremo vacío (solo `start_date` filtra "desde"; solo `end_date` filtra "hasta"). | yo |
| Fecha de inicio mayor que fecha de fin (`start_date > end_date`) | Mostrar aviso de validación en pantalla y bloquear la petición HTTP hasta corregirlo. | yo |
| Rango de fechas entre vistas | Independiente entre el Dashboard principal y la Vista comparativa B2B vs B2C, reutilizando el mismo componente de filtro. | yo |
| Formato de `increase_ratio` en Alertas | La API devuelve ratio decimal (ej. `0.4685`); el frontend multiplica por `100` para renderizar el incremento porcentual (`46.85%`). | yo |
| Validación de `threshold` (0.01–1.0) | Como el backend solo valida `minimum: 0`, el frontend valida el rango `0.01`–`1.0` en el input numérico (valor por defecto `0.3`) y bloquea envíos fuera de rango. | yo |
| Categorías por línea de negocio (B2B vs B2C) | Usar `GET /api/metrics/facets` para validar `business_types` (`B2B`, `B2C`) y el catálogo global de categorías, y `GET /api/metrics/categories/top?operation_type=income&business_type=B2B\|B2C` para obtener las categorías de ingreso reales de cada grupo. | yo |
| Cálculo del total de ingresos del grupo y porcentaje del Top 5 | Como `/api/metrics/categories/top` no devuelve el total acumulado del grupo, solicitar `limit=20` (cubre todas las categorías del dominio) o consultar `GET /api/metrics/comparison` por `business_type` para sumar el total de ingresos del grupo en frontend, calcular el porcentaje de cada categoría y renderizar el top 5. | yo |
| Datos del gráfico comparativo B2B vs B2C | Construir los dos puntos totales (Total B2B vs Total B2C) a partir de la suma de ingresos por grupo obtenida en el punto anterior, respetando el rango de fechas activo (`start_date`, `end_date`). | yo |
