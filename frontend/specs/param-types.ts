/**
 * @fileoverview API Request Parameter Types
 * 
 * Type definitions for Financial Metrics Dashboard API request parameters.
 * All parameters are verified against openapi.json.
 * 
 * @see verification.md - "Afirmaciones verificadas" for parameter source verification
 * @see api-types.ts - For response types and enum definitions
 */

import type { OperationType, BusinessType, Category } from './api-types';

/**
 * Date range filter for API requests.
 * 
 * Both parameters are optional. When only one is provided, the filter
 * operates as an open-ended range (from start_date, until end_date).
 * 
 * Example behaviors:
 * - `{ start_date: '2026-01-01' }` → all data from Jan 1, 2026 onwards
 * - `{ end_date: '2026-01-31' }` → all data up to Jan 31, 2026
 * - `{ start_date: '2026-01-01', end_date: '2026-01-31' }` → data in Jan 2026
 * - `{}` → all available data (no filter)
 * 
 * Frontend validation: If start_date > end_date, show validation error
 * and block HTTP request until corrected.
 * 
 * @see verification.md Decision: "Fecha de inicio mayor que fecha de fin"
 * @see verification.md Decision: "Una sola fecha rellena"
 */
export interface DateRangeFilter {
  /**
   * Start date for the range (inclusive).
   * 
   * Format: YYYY-MM-DD (ISO 8601 date string)
   * Example: "2026-01-01"
   * 
   * Optional. If omitted, no lower bound filter is applied.
   * 
   * @see FacetsResponse.min_date for available range
   */
  start_date?: string;

  /**
   * End date for the range (inclusive).
   * 
   * Format: YYYY-MM-DD (ISO 8601 date string)
   * Example: "2026-01-31"
   * 
   * Optional. If omitted, no upper bound filter is applied.
   * 
   * @see FacetsResponse.max_date for available range
   */
  end_date?: string;
}

/**
 * Request parameters for GET /api/metrics/alerts
 * 
 * Fetches periods with unexpected outcome (spending) increases.
 * All parameters are optional (defaults apply).
 * 
 * @see GET /api/metrics/alerts
 */
export interface AlertsParams extends DateRangeFilter {
  /**
   * Anomaly detection threshold.
   * 
   * Range: 0.01 – 1.0 (frontend validation)
   * Default: 0.3
   * 
   * Note: Backend accepts any value >= 0 (no maximum validation).
   * Frontend must enforce the 0.01–1.0 range in the input HTML element
   * (`<input type="number" min="0.01" max="1.0" value="0.3" />`)
   * and block HTTP requests for out-of-range values.
   * 
   * Semantics: Alert if (outcome_total - baseline_average) / baseline_average > threshold
   * 
   * Example:
   * - threshold = 0.3 → alert if 30% increase from baseline
   * - threshold = 0.5 → alert if 50% increase from baseline
   * 
   * @see verification.md Decision: "Validación de `threshold` (0.01–1.0)"
   */
  threshold?: number;

  /**
   * Time period granularity for grouping alerts.
   * 
   * Options:
   * - 'day' → alert per day
   * - 'week' → alert per week
   * - 'month' → alert per month (default)
   * 
   * Default: 'month'
   * 
   * Note: baseline_average calculation uses the same granularity
   * (3 preceding days/weeks/months).
   * 
   * @see AlertEntry.period
   */
  group_by?: 'day' | 'week' | 'month';

  /**
   * Filter alerts by business segment.
   * 
   * Optional. If omitted, alerts for both B2B and B2C are included.
   * 
   * @see BusinessType
   */
  business_type?: BusinessType;
}

/**
 * Request parameters for GET /api/metrics/categories/top
 * 
 * Fetches top N categories by amount for a business type/operation.
 * All parameters are optional (defaults apply).
 * 
 * @see GET /api/metrics/categories/top
 */
export interface TopCategoriesParams extends DateRangeFilter {
  /**
   * Operation type to filter.
   * 
   * Default: 'outcome'
   * 
   * Note: When operation_type='income', responses typically include only
   * 'sales' and 'others' categories (business domain rule).
   * 
   * @see OperationType
   * @see Category
   */
  operation_type?: OperationType;

  /**
   * Maximum number of categories to return.
   * 
   * Range: 1–20 (integer)
   * Default: 5
   * 
   * Note: Use limit=20 to fetch ALL possible categories of the domain.
   * This enables frontend to compute the group total and calculate
   * percentages for rendering (since API response includes only top N,
   * not the group aggregate).
   * 
   * @see verification.md Decision: "Cálculo del total de ingresos del grupo y porcentaje del Top 5"
   * @see CategoryEntry.total_amount
   */
  limit?: number;

  /**
   * Filter categories by business segment.
   * 
   * Optional. If omitted, categories for both B2B and B2C are included.
   * 
   * Note: Use this parameter twice (B2B and B2C separately) to fetch
   * top categories for each business line in the B2B vs B2C comparison view.
   * 
   * @see BusinessType
   * @see verification.md Decision: "Categorías por línea de negocio (B2B vs B2C)"
   */
  business_type?: BusinessType;
}

/**
 * Request parameters for GET /api/metrics
 * 
 * Fetches raw financial movements with optional filtering.
 * All parameters are optional (no filters when omitted).
 * 
 * @see GET /api/metrics
 */
export interface MetricsParams extends DateRangeFilter {
  /**
   * Filter movements by category.
   * 
   * Optional. If omitted, movements from all categories are included.
   * 
   * @see Category
   */
  category?: Category;

  /**
   * Filter movements by operation type (income or outcome).
   * 
   * Optional. If omitted, both income and outcome movements are included.
   * 
   * @see OperationType
   */
  operation_type?: OperationType;
}
