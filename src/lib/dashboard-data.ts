export const DEMO_AS_OF = "2026-12-16";
export const PRODUCTS = [
  "Industrial Ethanol 96%",
  "Industrial Ethanol 99.9%",
  "Fuel-Grade Ethanol",
  "Denatured Ethanol",
] as const;
export const PRODUCTION_LINES = ["Production Line A", "Production Line B", "Production Line C"] as const;
export const CUSTOMERS = [
  "Meridian Chemicals",
  "Apex Industrial Supply",
  "BluePeak Energy",
  "Orion Manufacturing",
  "Summit Distributors",
] as const;

export type Product = (typeof PRODUCTS)[number];
export type ProductionLine = (typeof PRODUCTION_LINES)[number];
export type OrderStatus =
  | "Pending"
  | "Processing"
  | "Ready for Dispatch"
  | "Dispatched"
  | "Delivered"
  | "Overdue";
export type InspectionStatus = "Passed" | "Failed" | "Pending";
export type StockStatus = "Healthy" | "Low" | "Critical";

export interface ProductionRecord {
  id: string;
  date: string;
  line: ProductionLine;
  product: Product;
  targetLitres: number;
  actualLitres: number;
  yieldPct: number;
  downtimeMinutes: number;
  status: "Above target" | "On target" | "Below target";
}

export interface SalesOrder {
  id: string;
  date: string;
  customer: (typeof CUSTOMERS)[number];
  product: Product;
  quantityLitres: number;
  unitPricePkr: number;
  revenuePkr: number;
  expectedDelivery: string;
  deliveredDate: string | null;
  status: OrderStatus;
}

export interface QualityInspection {
  id: string;
  date: string;
  product: Product;
  line: ProductionLine;
  purityPct: number;
  moisturePct: number;
  result: InspectionStatus;
  inspector: string;
  demoThreshold: string;
}

export interface InventorySnapshot {
  date: string;
  product: Product;
  openingStock: number;
  productionReceived: number;
  quantityDispatched: number;
  closingStock: number;
}

export interface InventorySummary {
  product: Product;
  openingStock: number;
  productionReceived: number;
  quantityDispatched: number;
  closingStock: number;
  minimumThreshold: number;
  status: StockStatus;
}

export interface DemoData {
  production: ProductionRecord[];
  orders: SalesOrder[];
  inspections: QualityInspection[];
  inventorySnapshots: InventorySnapshot[];
}

const INSPECTORS = ["Rina Malik", "Omar Farooq", "Sara Qureshi", "Hassan Ali"];
const UNIT_PRICES = [104, 119, 96, 111];
const OPENING_STOCK: Record<Product, number> = {
  "Industrial Ethanol 96%": 62_000,
  "Industrial Ethanol 99.9%": 1_680_000,
  "Fuel-Grade Ethanol": 84_000,
  "Denatured Ethanol": 72_000,
};
export const DEFAULT_THRESHOLDS: Record<Product, number> = {
  "Industrial Ethanol 96%": 480_000,
  "Industrial Ethanol 99.9%": 300_000,
  "Fuel-Grade Ethanol": 720_000,
  "Denatured Ethanol": 760_000,
};

const toDateKey = (dayOffset: number) => {
  const timestamp = Date.parse(`${DEMO_AS_OF}T12:00:00.000Z`) + dayOffset * 86_400_000;
  return new Date(timestamp).toISOString().slice(0, 10);
};

const roundTo = (value: number, precision: number) =>
  Math.round(value / precision) * precision;

export function createDemoData(): DemoData {
  const dates = Array.from({ length: 90 }, (_, index) => toDateKey(index - 89));
  const production: ProductionRecord[] = [];

  dates.forEach((date, dayIndex) => {
    PRODUCTION_LINES.forEach((line, lineIndex) => {
      const targetLitres = [23_400, 18_600, 16_200][lineIndex] ?? 16_200;
      const base =
        0.96 +
        Math.sin((dayIndex + 1) * (lineIndex + 1.7)) * 0.055 +
        Math.cos(dayIndex * 0.38 + lineIndex) * 0.028;
      const plannedShortfall = lineIndex === 1 && (dayIndex % 23 === 7 || dayIndex === 89);
      const factor = plannedShortfall ? 0.76 : base;
      const actualLitres = roundTo(targetLitres * factor, 10);
      const yieldPct = Math.round((94.8 + Math.sin(dayIndex * 0.31 + lineIndex) * 2.2) * 10) / 10;
      const downtimeMinutes = plannedShortfall
        ? 62 + ((dayIndex + lineIndex) % 31)
        : 8 + ((dayIndex * 13 + lineIndex * 17) % 42);

      production.push({
        id: `PR-${date.replaceAll("-", "")}-${lineIndex + 1}`,
        date,
        line,
        product: PRODUCTS[(dayIndex + lineIndex * 2) % PRODUCTS.length] ?? PRODUCTS[0],
        targetLitres,
        actualLitres,
        yieldPct,
        downtimeMinutes,
        status:
          actualLitres > targetLitres * 1.025
            ? "Above target"
            : actualLitres < targetLitres * 0.96
              ? "Below target"
              : "On target",
      });
    });
  });

  const orders: SalesOrder[] = [];
  dates.forEach((date, dayIndex) => {
    for (let orderIndex = 0; orderIndex < 4; orderIndex += 1) {
      const daysAgo = 89 - dayIndex;
      const isLate = orderIndex === 0 && dayIndex % 13 === 4;
      let status: OrderStatus;
      if (isLate) status = "Overdue";
      else if (daysAgo <= 1 && orderIndex === 0) status = "Pending";
      else if (daysAgo <= 3 && orderIndex === 1) status = "Processing";
      else if (daysAgo <= 5 && orderIndex === 2) status = "Ready for Dispatch";
      else if (daysAgo <= 7 && orderIndex === 3) status = "Dispatched";
      else status = (dayIndex + orderIndex) % 11 === 0 ? "Pending" : "Delivered";

      const product =
        orderIndex === 1 || orderIndex === 3
          ? PRODUCTS[1]
          : ([PRODUCTS[0], PRODUCTS[2], PRODUCTS[3]] as const)[(dayIndex + orderIndex) % 3] ?? PRODUCTS[0];
      const quantityLitres = roundTo(
        13_400 + Math.sin(dayIndex * 0.42 + orderIndex) * 1_600 + orderIndex * 210,
        100,
      );
      const unitPricePkr = UNIT_PRICES[PRODUCTS.indexOf(product)] ?? UNIT_PRICES[0] ?? 0;
      const expectedDelivery = toDateKey(dayIndex - 89 + 3 + ((dayIndex + orderIndex) % 4));
      const deliveredDate = status === "Delivered" ? expectedDelivery : null;

      orders.push({
        id: `SO-${String(dayIndex * 4 + orderIndex + 1).padStart(5, "0")}`,
        date,
        customer: CUSTOMERS[(dayIndex + orderIndex) % CUSTOMERS.length] ?? CUSTOMERS[0],
        product,
        quantityLitres,
        unitPricePkr,
        revenuePkr: quantityLitres * unitPricePkr,
        expectedDelivery,
        deliveredDate,
        status,
      });
    }
  });

  const inspectors = INSPECTORS;
  const inspections: QualityInspection[] = [];
  dates.forEach((date, dayIndex) => {
    for (let inspectionIndex = 0; inspectionIndex < 2; inspectionIndex += 1) {
      const sequence = dayIndex * 2 + inspectionIndex;
      const product = PRODUCTS[(dayIndex + inspectionIndex * 2) % PRODUCTS.length] ?? PRODUCTS[0];
      const productIndex = PRODUCTS.indexOf(product);
      const basePurity = [96.55, 99.94, 99.58, 96.92][productIndex] ?? 97;
      const purityPct = Math.round((basePurity + Math.sin(sequence * 0.57) * 0.14) * 100) / 100;
      const moisturePct = Math.round((0.31 + ((sequence * 7) % 39) / 100) * 100) / 100;
      const result: InspectionStatus =
        sequence % 31 === 0 ? "Pending" : sequence % 23 === 0 ? "Failed" : "Passed";

      inspections.push({
        id: `QC-${String(sequence + 1).padStart(5, "0")}`,
        date,
        product,
        line: PRODUCTION_LINES[(dayIndex + inspectionIndex) % PRODUCTION_LINES.length] ?? PRODUCTION_LINES[0],
        purityPct,
        moisturePct,
        result,
        inspector: inspectors[sequence % inspectors.length] ?? inspectors[0] ?? "Demo inspector",
        demoThreshold: productIndex === 1 ? "99.9% purity (demo assumption)" : "96.0% purity (demo assumption)",
      });
    }
  });

  const inventorySnapshots: InventorySnapshot[] = [];
  const balances = { ...OPENING_STOCK };
  dates.forEach((date) => {
    PRODUCTS.forEach((product) => {
      const openingStock = balances[product];
      const productionReceived = production
        .filter((record) => record.date === date && record.product === product)
        .reduce((sum, record) => sum + record.actualLitres, 0);
      const quantityDispatched = orders
        .filter((order) => order.date === date && order.product === product)
        .reduce((sum, order) => sum + order.quantityLitres, 0);
      const closingStock = openingStock + productionReceived - quantityDispatched;
      inventorySnapshots.push({
        date,
        product,
        openingStock,
        productionReceived,
        quantityDispatched,
        closingStock,
      });
      balances[product] = closingStock;
    });
  });

  return { production, orders, inspections, inventorySnapshots };
}

export const demoData = createDemoData();

export function getInventorySummary(
  data: DemoData,
  startDate: string,
  endDate: string,
  thresholds: Record<Product, number> = DEFAULT_THRESHOLDS,
): InventorySummary[] {
  return PRODUCTS.map((product) => {
    const records = data.inventorySnapshots.filter(
      (record) => record.product === product && record.date >= startDate && record.date <= endDate,
    );
    const first = records[0];
    const last = records.at(-1);
    const openingStock = first?.openingStock ?? OPENING_STOCK[product];
    const productionReceived = records.reduce((sum, record) => sum + record.productionReceived, 0);
    const quantityDispatched = records.reduce((sum, record) => sum + record.quantityDispatched, 0);
    const closingStock = last?.closingStock ?? openingStock;
    const minimumThreshold = thresholds[product];
    const status: StockStatus =
      closingStock < minimumThreshold
        ? "Critical"
        : closingStock < minimumThreshold * 1.35
          ? "Low"
          : "Healthy";

    return {
      product,
      openingStock,
      productionReceived,
      quantityDispatched,
      closingStock,
      minimumThreshold,
      status,
    };
  });
}

export function getProductionSummary(records: ProductionRecord[]) {
  const actual = records.reduce((sum, record) => sum + record.actualLitres, 0);
  const target = records.reduce((sum, record) => sum + record.targetLitres, 0);
  const downtime = records.reduce((sum, record) => sum + record.downtimeMinutes, 0);
  const yieldAverage = records.length
    ? records.reduce((sum, record) => sum + record.yieldPct, 0) / records.length
    : 0;
  return {
    actual,
    target,
    achievementPct: target ? (actual / target) * 100 : 0,
    downtime,
    averageYieldPct: yieldAverage,
  };
}

export function getQualitySummary(records: QualityInspection[]) {
  const passed = records.filter((record) => record.result === "Passed").length;
  const failed = records.filter((record) => record.result === "Failed").length;
  return {
    total: records.length,
    passed,
    failed,
    pending: records.filter((record) => record.result === "Pending").length,
    passRate: records.length ? (passed / records.length) * 100 : 0,
  };
}

export function formatLitres(value: number, compact = false) {
  return `${new Intl.NumberFormat("en-PK", compact ? { notation: "compact", maximumFractionDigits: 1 } : { maximumFractionDigits: 0 }).format(value)} L`;
}

export function formatPkr(value: number, compact = false) {
  const formatted = new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    ...(compact ? { notation: "compact" as const, maximumFractionDigits: 1 } : {}),
  }).format(value);
  return `PKR ${formatted}`;
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  return new Intl.DateTimeFormat("en", options).format(new Date(`${date}T12:00:00`));
}

export function getDateOffset(date: string, offsetDays: number) {
  const timestamp = Date.parse(`${date}T12:00:00.000Z`) + offsetDays * 86_400_000;
  return new Date(timestamp).toISOString().slice(0, 10);
}