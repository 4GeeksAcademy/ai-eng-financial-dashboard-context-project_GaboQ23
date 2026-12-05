/**
 * @fileoverview API Response Types
 * 
 * Type definitions for Financial Metrics Dashboard API responses.
 * All types are verified against openapi.json and real API responses.
 * 
 * @see verification.md - "Afirmaciones verificadas" for type source verification
 */

/**
 * Financial operation type.
 * 
 * @see GET /api/metrics/facets - operation_types response field
 * @see GET /api/metrics/alerts - operation_type response field
 * @see GET /api/metrics/categories/top - operation_type request parameter & response field
 * @see GET /api/metrics - operation_type request parameter & response field
 */
export type OperationType = 'income' | 'outcome';

/**
 * Business segment type.
 * 
 * @see GET /api/metrics/facets - business_types response field
 * @see GET /api/metrics/alerts - business_type request parameter
 * @see GET /api/metrics/categories/top - business_type request parameter
 */
export type BusinessType = 'B2B' | 'B2C';

/**
 * Financial movement category.
 * 
 * Valid categories are: administrative (overhead/HR), operational (day-to-day),
 * others (miscellaneous), sales (revenue), suppliers (COGS/vendor payments).
 * 
 * @see GET /api/metrics/facets - categories response field
 * @see GET /api/metrics - category request parameter & response field
 * @see GET /api/metrics/categories/top - category response field
 */
export type Category = 'administrative' | 'operational' | 'others' | 'sales' | 'suppliers';

/**
 * Response from GET /api/metrics/facets
 * 
 * Provides filter options and date range metadata for the dataset.
 * No request parameters required.
 * 
 * @see GET /api/metrics/facets
 */
export interface FacetsResponse {
  /**
   * Available operation types in the dataset.
   * 
   * @see OperationType
   */
  operation_types: OperationType[];

  /**
   * Available business types in the dataset.
   * 
   * @see BusinessType
   */
  business_types: BusinessType[];

  /**
   * Available categories in the dataset.
   * 
   * @see Category
   */
  categories: Category[];

  /**
   * Earliest date in the dataset.
   * 
   * Format: YYYY-MM-DD (ISO 8601 date string)
   * Example: "2025-12-02"
   * 
   * @see DateRangeFilter.start_date
   */
  min_date: string;

  /**
   * Latest date in the dataset.
   * 
   * Format: YYYY-MM-DD (ISO 8601 date string)
   * Example: "2026-11-27"
   * 
   * @see DateRangeFilter.end_date
   */
  max_date: string;
}

/**
 * Single anomaly alert entry in alerts response.
 * 
 * Represents a period where outcome (spending) increased unexpectedly
 * compared to its 3-period moving average baseline.
 * 
 * @see GET /api/metrics/alerts
 */
export interface AlertEntry {
  /**
   * Period identifier (year-month format for monthly granularity).
   * 
   * Format: YYYY-MM
   * Example: "2026-03"
   * 
   * @see GroupBy - Determined by group_by request parameter (default "month")
   */
  period: string;

  /**
   * Total outcome (spending) amount for this period.
   * 
   * Format: Decimal number, non-negative
   * Example: 88076.9
   * Currency: USD (assumed)
   * 
   * @see OperationType "outcome"
   */
  outcome_total: number;

  /**
   * Average outcome over the 3 preceding periods (baseline).
   * 
   * Format: Decimal number, non-negative
   * Example: 59977.58
   * Currency: USD (assumed)
   * 
   * Used to detect anomalies: if outcome_total > baseline_average * (1 + threshold),
   * this period is flagged as an alert.
   */
  baseline_average: number;

  /**
   * Ratio of increase from baseline to actual outcome.
   * 
   * Format: Decimal ratio (NOT percentage)
   * Example: 0.4685 represents a 46.85% increase
   * 
   * Calculation: (outcome_total - baseline_average) / baseline_average
   * 
   * To display as percentage in UI: increase_ratio * 100
   * To display as "46.85%": (increase_ratio * 100).toFixed(2) + '%'
   * 
   * @see verification.md Decision: "Formato de `increase_ratio` en Alertas"
   */
  increase_ratio: number;
}

/**
 * Response from GET /api/metrics/alerts
 * 
 * Array of anomaly alerts. Empty array if no anomalies detected above threshold.
 * 
 * @see GET /api/metrics/alerts
 */
export type AlertsResponse = AlertEntry[];

/**
 * Single category with its income total in top categories response.
 * 
 * Represents one of the top N income categories for a business type.
 * 
 * @see GET /api/metrics/categories/top
 */
export interface CategoryEntry {
  /**
   * Category name.
   * 
   * @see Category
   */
  category: Category;

  /**
   * Operation type for this category.
   * 
   * Note: When called with operation_type=income, all entries have operation_type='income'.
   * 
   * @see OperationType
   */
  operation_type: OperationType;

  /**
   * Total amount (income) for this category in the requested period/group.
   * 
   * Format: Decimal number, positive (> 0)
   * Example: 1132097.38
   * Currency: USD (assumed)
   * 
   * Note: This is the total for THIS category only, NOT the group total.
   * To calculate percentage of group: total_amount / group_total * 100
   * Group total must be computed by summing all entries or fetching separately.
   * 
   * @see verification.md Decision: "Cálculo del total de ingresos del grupo y porcentaje del Top 5"
   */
  total_amount: number;
}

/**
 * Response from GET /api/metrics/categories/top
 * 
 * Array of top N categories by amount. Empty array if no categories match filters.
 * 
 * @see GET /api/metrics/categories/top
 */
export type TopCategoriesResponse = CategoryEntry[];

/**
 * Single financial movement record.
 * 
 * Represents one income or outcome transaction.
 * 
 * @see GET /api/metrics
 */
export interface FinancialMovement {
  /**
   * Transaction date.
   * 
   * Format: YYYY-MM-DD (ISO 8601 date string)
   * Example: "2025-12-02"
   * 
   * Note: Received as string from API (FastAPI JSON serialization of Python date object).
   * Do NOT parse as Date object unless date arithmetic is needed.
   * String comparison works correctly for chronological sorting.
   * 
   * @see verification.md Decision: "Rango de fechas entre vistas"
   */
  create_date: string;

  /**
   * Transaction amount.
   * 
   * Format: Decimal number, positive (> 0)
   * Example: 6001.75
   * Currency: USD (assumed)
   * 
   * Combined with operation_type to determine income vs outcome.
   */
  amount: number;

  /**
   * Transaction type (income or outcome).
   * 
   * @see OperationType
   */
  operation_type: OperationType;

  /**
   * Business function/category of this transaction.
   * 
   * @see Category
   */
  category: Category;

  /**
   * Customer/vendor segment (B2B or B2C).
   * 
   * @see BusinessType
   */
  business_type: BusinessType;
}

/**
 * Response from GET /api/metrics
 * 
 * Array of financial movements. Empty array if no movements match filters.
 * Returns raw movements; frontend computes KPIs (income, outcome, profit, profit %).
 * 
 * @see GET /api/metrics
 */
export type MetricsResponse = FinancialMovement[];
