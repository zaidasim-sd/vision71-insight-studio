import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { differenceInCalendarDays, format, parseISO, subDays } from "date-fns";
import {
  INITIAL_ALERTS,
  INITIAL_INVENTORY_RECORDS,
  PRODUCTION_RECORDS,
  QUALITY_INSPECTIONS,
  REFERENCE_TODAY,
  SALES_ORDERS,
  computeInventoryStatus,
} from "../data/synthetic-data";
import type {
  DatePreset,
  DateRange,
  InventoryRecord,
  OperationalAlert,
  ProductCategory,
  ProductionRecord,
  QualityInspection,
  SalesOrder,
} from "../types/dashboard";

type Theme = "light" | "dark";

interface DashboardContextValue {
  theme: Theme;
  toggleTheme: () => void;
  dateRange: DateRange;
  setDatePreset: (preset: DatePreset) => void;
  setCustomDateRange: (from: string, to: string) => void;
  resetGlobalFilters: () => void;
  previousRange: { from: string; to: string };
  productionRecords: ProductionRecord[];
  previousProductionRecords: ProductionRecord[];
  salesOrders: SalesOrder[];
  previousSalesOrders: SalesOrder[];
  inventoryRecords: InventoryRecord[];
  updateInventoryThreshold: (product: ProductCategory, thresholdLitres: number) => void;
  qualityInspections: QualityInspection[];
  previousQualityInspections: QualityInspection[];
  alerts: OperationalAlert[];
  dismissAlert: (id: string) => void;
  restoreAlerts: () => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

const STORAGE_THEME_KEY = "v71_demo_theme";
const STORAGE_DISMISSED_ALERTS_KEY = "v71_demo_dismissed_alerts";
const STORAGE_THRESHOLDS_KEY = "v71_demo_inventory_thresholds";

function getRangeForPreset(preset: DatePreset): DateRange {
  const today = new Date(`${REFERENCE_TODAY}T12:00:00Z`);
  if (preset === "today") {
    return { preset, from: REFERENCE_TODAY, to: REFERENCE_TODAY };
  }
  if (preset === "7d") {
    return {
      preset,
      from: format(subDays(today, 6), "yyyy-MM-dd"),
      to: REFERENCE_TODAY,
    };
  }
  if (preset === "90d") {
    return {
      preset,
      from: format(subDays(today, 89), "yyyy-MM-dd"),
      to: REFERENCE_TODAY,
    };
  }
  // Default: 30d
  return {
    preset: "30d",
    from: format(subDays(today, 29), "yyyy-MM-dd"),
    to: REFERENCE_TODAY,
  };
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [dateRange, setDateRange] = useState<DateRange>(() => getRangeForPreset("30d"));
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const [customThresholds, setCustomThresholds] = useState<
    Partial<Record<ProductCategory, number>>
  >({});

  // Hydrate persisted demo preferences on client
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_THEME_KEY) as Theme | null;
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
      }
      const savedDismissed = localStorage.getItem(STORAGE_DISMISSED_ALERTS_KEY);
      if (savedDismissed) {
        setDismissedAlertIds(JSON.parse(savedDismissed));
      }
      const savedThresholds = localStorage.getItem(STORAGE_THRESHOLDS_KEY);
      if (savedThresholds) {
        setCustomThresholds(JSON.parse(savedThresholds));
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === "light" ? "dark" : "light"));

  const setDatePreset = (preset: DatePreset) => {
    if (preset === "custom") return;
    setDateRange(getRangeForPreset(preset));
  };

  const setCustomDateRange = (from: string, to: string) => {
    if (!from || !to || from > to) return;
    setDateRange({ preset: "custom", from, to });
  };

  const resetGlobalFilters = () => {
    setDateRange(getRangeForPreset("30d"));
  };

  const previousRange = useMemo(() => {
    const fromDate = parseISO(dateRange.from);
    const toDate = parseISO(dateRange.to);
    const spanDays = Math.max(1, differenceInCalendarDays(toDate, fromDate) + 1);
    const prevTo = subDays(fromDate, 1);
    const prevFrom = subDays(prevTo, spanDays - 1);
    return {
      from: format(prevFrom, "yyyy-MM-dd"),
      to: format(prevTo, "yyyy-MM-dd"),
    };
  }, [dateRange]);

  const productionRecords = useMemo(
    () =>
      PRODUCTION_RECORDS.filter(
        (r) => r.date >= dateRange.from && r.date <= dateRange.to
      ),
    [dateRange]
  );

  const previousProductionRecords = useMemo(
    () =>
      PRODUCTION_RECORDS.filter(
        (r) => r.date >= previousRange.from && r.date <= previousRange.to
      ),
    [previousRange]
  );

  const salesOrders = useMemo(
    () =>
      SALES_ORDERS.filter(
        (o) => o.orderDate >= dateRange.from && o.orderDate <= dateRange.to
      ),
    [dateRange]
  );

  const previousSalesOrders = useMemo(
    () =>
      SALES_ORDERS.filter(
        (o) => o.orderDate >= previousRange.from && o.orderDate <= previousRange.to
      ),
    [previousRange]
  );

  const qualityInspections = useMemo(
    () =>
      QUALITY_INSPECTIONS.filter(
        (q) => q.date >= dateRange.from && q.date <= dateRange.to
      ),
    [dateRange]
  );

  const previousQualityInspections = useMemo(
    () =>
      QUALITY_INSPECTIONS.filter(
        (q) => q.date >= previousRange.from && q.date <= previousRange.to
      ),
    [previousRange]
  );

  const inventoryRecords = useMemo(() => {
    return INITIAL_INVENTORY_RECORDS.map((rec) => {
      const threshold = customThresholds[rec.product] ?? rec.minimumThresholdLitres;
      return {
        ...rec,
        minimumThresholdLitres: threshold,
        status: computeInventoryStatus(rec.closingStockLitres, threshold),
      };
    });
  }, [customThresholds]);

  const updateInventoryThreshold = (product: ProductCategory, thresholdLitres: number) => {
    const next = { ...customThresholds, [product]: Math.max(1000, thresholdLitres) };
    setCustomThresholds(next);
    try {
      localStorage.setItem(STORAGE_THRESHOLDS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const alerts = useMemo(
    () => INITIAL_ALERTS.filter((a) => !dismissedAlertIds.includes(a.id)),
    [dismissedAlertIds]
  );

  const dismissAlert = (id: string) => {
    const next = [...dismissedAlertIds, id];
    setDismissedAlertIds(next);
    try {
      localStorage.setItem(STORAGE_DISMISSED_ALERTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const restoreAlerts = () => {
    setDismissedAlertIds([]);
    try {
      localStorage.removeItem(STORAGE_DISMISSED_ALERTS_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <DashboardContext.Provider
      value={{
        theme,
        toggleTheme,
        dateRange,
        setDatePreset,
        setCustomDateRange,
        resetGlobalFilters,
        previousRange,
        productionRecords,
        previousProductionRecords,
        salesOrders,
        previousSalesOrders,
        inventoryRecords,
        updateInventoryThreshold,
        qualityInspections,
        previousQualityInspections,
        alerts,
        dismissAlert,
        restoreAlerts,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return ctx;
}
