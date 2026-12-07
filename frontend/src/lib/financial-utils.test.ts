import { describe, expect, it } from "vitest";

import {
  computeKPIs,
  computeMonthlyData,
  formatCurrency,
  formatPercent,
} from "./financial-utils";
import type { FinancialMovement } from "./financial-types";

const sampleMovements: FinancialMovement[] = [
  {
    create_date: "2024-01-10",
    amount: 1000,
    operation_type: "income",
    category: "sales",
    business_type: "B2B",
  },
  {
    create_date: "2024-01-15",
    amount: 250,
    operation_type: "outcome",
    category: "suppliers",
    business_type: "B2B",
  },
  {
    create_date: "2024-02-01",
    amount: 500,
    operation_type: "income",
    category: "sales",
    business_type: "B2C",
  },
];

describe("computeKPIs", () => {
  describe("main calculations", () => {
    it("calculates totals and profit values", () => {
      const metrics = computeKPIs(sampleMovements);

      // Verify key metrics; ignore minor floating point variations
      expect(metrics).toMatchObject({
        totalIncome: 1500,
        totalOutcome: 250,
        profit: 1250,
      });
      expect(metrics.profitPercent).toBeCloseTo((1250 / 1500) * 100, 5);
    });

    it("returns positive profit when income exceeds outcome", () => {
      const movements: FinancialMovement[] = [
        {
          create_date: "2024-01-01",
          amount: 1000,
          operation_type: "income",
          category: "sales",
          business_type: "B2B",
        },
        {
          create_date: "2024-01-05",
          amount: 300,
          operation_type: "outcome",
          category: "operational",
          business_type: "B2B",
        },
      ];

      const metrics = computeKPIs(movements);
      expect(metrics).toMatchObject({
        totalIncome: 1000,
        totalOutcome: 300,
        profit: 700,
      });
      expect(metrics.profitPercent).toBeCloseTo(70, 1);
    });
  });

  describe("edge cases", () => {
    it("returns 0 profitPercent when there is no income", () => {
      const onlyOutcomes: FinancialMovement[] = [
        {
          create_date: "2024-03-05",
          amount: 350,
          operation_type: "outcome",
          category: "operational",
          business_type: "B2B",
        },
      ];

      const metrics = computeKPIs(onlyOutcomes);
      expect(metrics).toMatchObject({
        totalIncome: 0,
        totalOutcome: 350,
        profit: -350,
      });
      expect(metrics.profitPercent).toBe(0);
    });

    it("handles negative profit (expenses exceed income)", () => {
      const movements: FinancialMovement[] = [
        {
          create_date: "2024-01-01",
          amount: 500,
          operation_type: "income",
          category: "sales",
          business_type: "B2B",
        },
        {
          create_date: "2024-01-05",
          amount: 800,
          operation_type: "outcome",
          category: "operational",
          business_type: "B2B",
        },
      ];

      const metrics = computeKPIs(movements);
      expect(metrics).toMatchObject({
        totalIncome: 500,
        totalOutcome: 800,
        profit: -300,
      });
      expect(metrics.profitPercent).toBeCloseTo(-60, 1);
    });

    it("returns all zeros for empty movements", () => {
      const metrics = computeKPIs([]);
      expect(metrics).toMatchObject({
        totalIncome: 0,
        totalOutcome: 0,
        profit: 0,
        profitPercent: 0,
      });
    });
  });
});

describe("computeMonthlyData", () => {
  describe("sorting and aggregation", () => {
    it("returns chronological year-month points with aggregated totals", () => {
      const unsortedCrossYearMovements: FinancialMovement[] = [
        {
          create_date: "2026-01-08",
          amount: 300,
          operation_type: "income",
          category: "sales",
          business_type: "B2C",
        },
        {
          create_date: "2025-12-05",
          amount: 200,
          operation_type: "outcome",
          category: "operational",
          business_type: "B2B",
        },
        {
          create_date: "2025-12-03",
          amount: 1000,
          operation_type: "income",
          category: "sales",
          business_type: "B2B",
        },
      ];
      const monthlyData = computeMonthlyData(unsortedCrossYearMovements);

      expect(monthlyData).toHaveLength(2);
      expect(monthlyData[0]).toMatchObject({
        month: "Dec 2025",
        income: 1000,
        outcome: 200,
      });
      expect(monthlyData[0].profitPercent).toBeCloseTo(80, 1);
      expect(monthlyData[1]).toMatchObject({
        month: "Jan 2026",
        income: 300,
        outcome: 0,
      });
      expect(monthlyData[1].profitPercent).toBeCloseTo(100, 1);
    });

    it("aggregates multiple transactions in the same month", () => {
      const movements: FinancialMovement[] = [
        {
          create_date: "2024-01-05",
          amount: 500,
          operation_type: "income",
          category: "sales",
          business_type: "B2B",
        },
        {
          create_date: "2024-01-15",
          amount: 300,
          operation_type: "income",
          category: "sales",
          business_type: "B2C",
        },
        {
          create_date: "2024-01-20",
          amount: 150,
          operation_type: "outcome",
          category: "operational",
          business_type: "B2B",
        },
      ];

      const monthlyData = computeMonthlyData(movements);
      expect(monthlyData).toHaveLength(1);
      expect(monthlyData[0]).toMatchObject({
        month: "Jan 2024",
        income: 800,
        outcome: 150,
      });
      expect(monthlyData[0].profitPercent).toBeCloseTo((650 / 800) * 100, 1);
    });
  });

  describe("edge cases", () => {
    it("returns empty array for no movements", () => {
      const monthlyData = computeMonthlyData([]);
      expect(monthlyData).toEqual([]);
    });

    it("handles month with only expenses (zero profit percent)", () => {
      const movements: FinancialMovement[] = [
        {
          create_date: "2024-01-10",
          amount: 200,
          operation_type: "outcome",
          category: "operational",
          business_type: "B2B",
        },
      ];

      const monthlyData = computeMonthlyData(movements);
      expect(monthlyData).toHaveLength(1);
      expect(monthlyData[0]).toMatchObject({
        month: "Jan 2024",
        income: 0,
        outcome: 200,
        profitPercent: 0,
      });
    });

    it("handles month with only income (100% profit percent)", () => {
      const movements: FinancialMovement[] = [
        {
          create_date: "2024-02-15",
          amount: 500,
          operation_type: "income",
          category: "sales",
          business_type: "B2C",
        },
      ];

      const monthlyData = computeMonthlyData(movements);
      expect(monthlyData).toHaveLength(1);
      expect(monthlyData[0]).toMatchObject({
        month: "Feb 2024",
        income: 500,
        outcome: 0,
      });
      expect(monthlyData[0].profitPercent).toBeCloseTo(100, 1);
    });

    it("spans multiple years correctly", () => {
      const movements: FinancialMovement[] = [
        {
          create_date: "2023-12-20",
          amount: 400,
          operation_type: "income",
          category: "sales",
          business_type: "B2B",
        },
        {
          create_date: "2024-01-10",
          amount: 600,
          operation_type: "income",
          category: "sales",
          business_type: "B2B",
        },
      ];

      const monthlyData = computeMonthlyData(movements);
      expect(monthlyData).toHaveLength(2);
      expect(monthlyData[0]).toMatchObject({
        month: "Dec 2023",
        income: 400,
        outcome: 0,
      });
      expect(monthlyData[1]).toMatchObject({
        month: "Jan 2024",
        income: 600,
        outcome: 0,
      });
    });
  });
});

describe("formatters", () => {
  describe("formatCurrency", () => {
    it("formats currency without decimals", () => {
      expect(formatCurrency(1234.56)).toBe("$1,235");
    });

    it("rounds down small amounts", () => {
      expect(formatCurrency(99.49)).toBe("$99");
    });

    it("formats zero correctly", () => {
      expect(formatCurrency(0)).toBe("$0");
    });

    it("formats negative values", () => {
      expect(formatCurrency(-500.75)).toBe("-$501");
    });

    it("formats large amounts with thousand separators", () => {
      expect(formatCurrency(1234567.89)).toBe("$1,234,568");
    });
  });

  describe("formatPercent", () => {
    it("formats percent with one decimal", () => {
      expect(formatPercent(15.555)).toBe("15.6%");
    });

    it("formats zero percent correctly", () => {
      expect(formatPercent(0)).toBe("0.0%");
    });

    it("formats negative percent", () => {
      expect(formatPercent(-25.4)).toBe("-25.4%");
    });

    it("formats 100% and beyond", () => {
      expect(formatPercent(100)).toBe("100.0%");
      expect(formatPercent(150.5)).toBe("150.5%");
    });

    it("rounds to one decimal place", () => {
      expect(formatPercent(33.333)).toBe("33.3%");
      expect(formatPercent(66.666)).toBe("66.7%");
    });
  });
});

