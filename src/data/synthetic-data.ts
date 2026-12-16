import { format, subDays } from "date-fns";
import type {
  ActivityEvent,
  InventoryMovement,
  InventoryRecord,
  InventoryStatus,
  OperationalAlert,
  OrderStatus,
  ProductCategory,
  ProductionLine,
  ProductionRecord,
  ProductionStatus,
  QualityInspection,
  SalesOrder,
} from "../types/dashboard";

export const REFERENCE_TODAY = "2026-12-16";

export const PRODUCTS: ProductCategory[] = [
  "Industrial Ethanol 96%",
  "Industrial Ethanol 99.9%",
  "Fuel-Grade Ethanol",
  "Denatured Ethanol",
];

export const PRODUCTION_LINES: ProductionLine[] = [
  "Production Line A",
  "Production Line B",
  "Production Line C",
];

export const CUSTOMERS = [
  "Meridian Chemicals",
  "Apex Industrial Supply",
  "BluePeak Energy",
  "Orion Manufacturing",
  "Summit Distributors",
];

export const INSPECTORS = [
  "Tariq Mahmood",
  "Sanaullah Khan",
  "Ayesha Siddiqui",
  "Kamran Qureshi",
];

export const UNIT_PRICES_PKR: Record<ProductCategory, number> = {
  "Industrial Ethanol 96%": 245,
  "Industrial Ethanol 99.9%": 310,
  "Fuel-Grade Ethanol": 220,
  "Denatured Ethanol": 205,
};

// Deterministic pseudo-random generator so synthetic data is 100% consistent across renders
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const rand = seededRandom(712026);

function isoDayOffset(daysAgo: number): string {
  const base = new Date(`${REFERENCE_TODAY}T12:00:00Z`);
  return format(subDays(base, daysAgo), "yyyy-MM-dd");
}

function computeProductionStatus(actual: number, target: number, downtime: number): ProductionStatus {
  if (downtime >= 150) return "Maintenance";
  const ratio = actual / target;
  if (ratio >= 1.03) return "Exceeding";
  if (ratio >= 0.95) return "On Target";
  return "Below Target";
}

function generateProductionRecords(): ProductionRecord[] {
  const records: ProductionRecord[] = [];
  let seq = 1001;

  for (let daysAgo = 89; daysAgo >= 0; daysAgo--) {
    const date = isoDayOffset(daysAgo);

    for (const line of PRODUCTION_LINES) {
      const productIndex = (daysAgo + PRODUCTION_LINES.indexOf(line)) % PRODUCTS.length;
      const product = PRODUCTS[productIndex];
      const baseTarget =
        line === "Production Line A" ? 18000 : line === "Production Line B" ? 16000 : 14000;

      // Introduce realistic operational variation: Line B has a recent shortfall
      let efficiencyFactor = 0.94 + rand() * 0.14; // 94% to 108%
      let downtimeMinutes = Math.round(rand() * 35);

      if (line === "Production Line B" && daysAgo <= 5) {
        efficiencyFactor = 0.78 + rand() * 0.09; // Below target
        downtimeMinutes = 65 + Math.round(rand() * 55);
      } else if (rand() < 0.06) {
        efficiencyFactor = 0.68 + rand() * 0.12;
        downtimeMinutes = 120 + Math.round(rand() * 60);
      }

      const actualLitres = Math.round(baseTarget * efficiencyFactor);
      const yieldPercent = Number((92.5 + (efficiencyFactor - 0.85) * 20 + rand() * 1.5).toFixed(1));
      const clampedYield = Math.min(99.2, Math.max(84.0, yieldPercent));
      const status = computeProductionStatus(actualLitres, baseTarget, downtimeMinutes);

      records.push({
        id: `PRD-${seq++}`,
        date,
        line,
        product,
        targetLitres: baseTarget,
        actualLitres,
        yieldPercent: clampedYield,
        downtimeMinutes,
        status,
        notes:
          status === "Below Target"
            ? "Feedstock pressure variance caused reduced throughput."
            : status === "Maintenance"
              ? "Scheduled valve & distillation column inspection."
              : undefined,
      });
    }
  }

  return records;
}

function generateSalesOrders(): SalesOrder[] {
  const orders: SalesOrder[] = [];
  let seq = 4001;

  for (let daysAgo = 89; daysAgo >= 0; daysAgo--) {
    const orderDate = isoDayOffset(daysAgo);
    const ordersToday = daysAgo % 3 === 0 ? 2 : 1;

    for (let i = 0; i < ordersToday; i++) {
      const customer = CUSTOMERS[(daysAgo + i) % CUSTOMERS.length];
      const product = PRODUCTS[(daysAgo * 2 + i) % PRODUCTS.length];
      const quantityLitres = (Math.floor(rand() * 12) + 4) * 1000; // 4,000 - 15,000 L
      const unitPricePkr = UNIT_PRICES_PKR[product];
      const totalRevenuePkr = quantityLitres * unitPricePkr;

      const expectedDeliveryDate = isoDayOffset(Math.max(0, daysAgo - 4));
      let status: OrderStatus = "Delivered";
      let actualDeliveryDate: string | undefined = expectedDeliveryDate;

      if (daysAgo === 0) {
        status = i === 0 ? "Pending" : "Processing";
        actualDeliveryDate = undefined;
      } else if (daysAgo <= 2) {
        status = i === 0 ? "Ready for Dispatch" : "Dispatched";
        actualDeliveryDate = undefined;
      } else if (daysAgo <= 6 && i === 0 && daysAgo % 2 === 0) {
        status = "Overdue";
        actualDeliveryDate = undefined;
      } else if (daysAgo === 4) {
        status = "Pending";
        actualDeliveryDate = undefined;
      }

      orders.push({
        id: `ORD-${seq++}`,
        orderDate,
        customer,
        product,
        quantityLitres,
        unitPricePkr,
        totalRevenuePkr,
        status,
        expectedDeliveryDate,
        actualDeliveryDate,
      });
    }
  }

  return orders;
}

export function computeInventoryStatus(
  closingStockLitres: number,
  minimumThresholdLitres: number
): InventoryStatus {
  if (closingStockLitres < minimumThresholdLitres) return "Critical";
  if (closingStockLitres <= minimumThresholdLitres * 1.25) return "Low";
  return "Healthy";
}

function generateInventoryRecords(
  production: ProductionRecord[],
  orders: SalesOrder[]
): InventoryRecord[] {
  const openingMap: Record<ProductCategory, number> = {
    "Industrial Ethanol 96%": 42000,
    "Industrial Ethanol 99.9%": 28000,
    "Fuel-Grade Ethanol": 55000,
    "Denatured Ethanol": 36000,
  };

  const thresholdMap: Record<ProductCategory, number> = {
    "Industrial Ethanol 96%": 35000,
    "Industrial Ethanol 99.9%": 32000,
    "Fuel-Grade Ethanol": 40000,
    "Denatured Ethanol": 25000,
  };

  return PRODUCTS.map((product) => {
    const openingStockLitres = openingMap[product];
    const prodReceived = production
      .filter((p) => p.product === product)
      .reduce((sum, p) => sum + p.actualLitres, 0);

    const dispatched = orders
      .filter(
        (o) =>
          o.product === product && (o.status === "Delivered" || o.status === "Dispatched")
      )
      .reduce((sum, o) => sum + o.quantityLitres, 0);

    // Keep closing stock realistic and positive
    const adjustedDispatched = Math.min(dispatched, openingStockLitres + prodReceived - 18000);
    const closingStockLitres =
      product === "Industrial Ethanol 99.9%"
        ? 34500 // Approaching 32,000 threshold -> Low
        : openingStockLitres + prodReceived - adjustedDispatched;

    const minimumThresholdLitres = thresholdMap[product];
    const status = computeInventoryStatus(closingStockLitres, minimumThresholdLitres);

    const movements: InventoryMovement[] = [
      {
        id: `MOV-${product.slice(0, 3).toUpperCase()}-1`,
        date: isoDayOffset(2),
        type: "Production Received",
        quantityLitres: 15800,
        reference: "Batch #N-902",
      },
      {
        id: `MOV-${product.slice(0, 3).toUpperCase()}-2`,
        date: isoDayOffset(1),
        type: "Order Dispatched",
        quantityLitres: -9000,
        reference: "ORD-4120",
      },
      {
        id: `MOV-${product.slice(0, 3).toUpperCase()}-3`,
        date: REFERENCE_TODAY,
        type: "Production Received",
        quantityLitres: 14200,
        reference: "Batch #N-908",
      },
    ];

    return {
      product,
      openingStockLitres,
      productionReceivedLitres: prodReceived,
      quantityDispatchedLitres:
        product === "Industrial Ethanol 99.9%"
          ? openingStockLitres + prodReceived - 34500
          : adjustedDispatched,
      closingStockLitres,
      minimumThresholdLitres,
      status,
      movements,
    };
  });
}

function generateQualityInspections(): QualityInspection[] {
  const inspections: QualityInspection[] = [];
  let seq = 7001;

  for (let daysAgo = 89; daysAgo >= 0; daysAgo -= 2) {
    const date = isoDayOffset(daysAgo);
    const product = PRODUCTS[daysAgo % PRODUCTS.length];
    const line = PRODUCTION_LINES[daysAgo % PRODUCTION_LINES.length];
    const inspector = INSPECTORS[daysAgo % INSPECTORS.length];

    const targetPurity = product === "Industrial Ethanol 99.9%" ? 99.9 : 96.2;
    let purityPercent = Number((targetPurity - 0.2 + rand() * 0.35).toFixed(2));
    let moisturePercent = Number((0.15 + rand() * 0.25).toFixed(2));
    let result: QualityInspection["result"] = "Passed";
    let notes: string | undefined;

    if (daysAgo === 3 || daysAgo === 15) {
      result = "Pending Review";
      purityPercent = Number((targetPurity - 0.35).toFixed(2));
      notes = "Awaiting secondary lab chromatography confirmation.";
    } else if (daysAgo === 7 || daysAgo === 11 || daysAgo === 21 || daysAgo === 35) {
      result = "Failed";
      purityPercent = Number((targetPurity - 1.4).toFixed(2));
      moisturePercent = 0.82;
      notes = "Moisture content exceeded demo specification (0.50% max). Batch quarantined.";
    }

    inspections.push({
      id: `QC-${seq++}`,
      date,
      product,
      line,
      purityPercent: Math.min(99.98, purityPercent),
      moisturePercent,
      result,
      inspector,
      notes,
    });
  }

  return inspections;
}

export const PRODUCTION_RECORDS: ProductionRecord[] = generateProductionRecords();
export const SALES_ORDERS: SalesOrder[] = generateSalesOrders();
export const INITIAL_INVENTORY_RECORDS: InventoryRecord[] = generateInventoryRecords(
  PRODUCTION_RECORDS,
  SALES_ORDERS
);
export const QUALITY_INSPECTIONS: QualityInspection[] = generateQualityInspections();

export const INITIAL_ALERTS: OperationalAlert[] = [
  {
    id: "ALT-1",
    severity: "Critical",
    title: "Production Line B below daily target",
    description:
      "Production Line B averaged 82% of its 16,000 L daily target over the last 5 days due to feedstock pressure variance.",
    contextDate: REFERENCE_TODAY,
    suggestedAction: "Review Line B downtime logs and rebalance shift schedule.",
    targetRoute: "/production",
    dismissible: false,
  },
  {
    id: "ALT-2",
    severity: "Warning",
    title: "Industrial Ethanol 99.9% approaching minimum threshold",
    description:
      "Closing stock is 34,500 L against a 32,000 L minimum operating threshold (within 8% buffer).",
    contextDate: REFERENCE_TODAY,
    suggestedAction: "Schedule priority distillation run or adjust dispatch allocation.",
    targetRoute: "/inventory",
    dismissible: false,
  },
  {
    id: "ALT-3",
    severity: "Warning",
    title: "Customer orders awaiting dispatch or overdue",
    description:
      "4 active customer orders require immediate dispatch coordination, including overdue deliveries.",
    contextDate: REFERENCE_TODAY,
    suggestedAction: "Prioritize overdue orders in the Sales & Orders queue.",
    targetRoute: "/sales",
    dismissible: false,
  },
  {
    id: "ALT-4",
    severity: "Information",
    title: "One quality inspection pending secondary review",
    description:
      "Inspection QC-7045 for Industrial Ethanol 96% is awaiting secondary lab confirmation.",
    contextDate: isoDayOffset(2),
    suggestedAction: "Verify lab sign-off in Quality Control.",
    targetRoute: "/quality",
    dismissible: true,
  },
];

export const RECENT_ACTIVITY: ActivityEvent[] = [
  {
    id: "ACT-1",
    timestamp: "10:42 AM",
    activity: "Production batch completed on Line A",
    category: "Production",
    relatedEntity: "Industrial Ethanol 96% (18,450 L)",
    status: "Completed",
    targetRoute: "/production",
  },
  {
    id: "ACT-2",
    timestamp: "09:55 AM",
    activity: "Order dispatched to Meridian Chemicals",
    category: "Sales",
    relatedEntity: "ORD-4120 (9,000 L)",
    status: "Completed",
    targetRoute: "/sales",
  },
  {
    id: "ACT-3",
    timestamp: "09:15 AM",
    activity: "Inventory threshold warning triggered",
    category: "Inventory",
    relatedEntity: "Industrial Ethanol 99.9%",
    status: "Warning",
    targetRoute: "/inventory",
  },
  {
    id: "ACT-4",
    timestamp: "08:30 AM",
    activity: "Quality inspection flagged for review",
    category: "Quality",
    relatedEntity: "QC-7045 — Line B",
    status: "Info",
    targetRoute: "/quality",
  },
  {
    id: "ACT-5",
    timestamp: "Yesterday",
    activity: "Daily production target missed",
    category: "Production",
    relatedEntity: "Production Line B (-2,840 L)",
    status: "Critical",
    targetRoute: "/production",
  },
];
