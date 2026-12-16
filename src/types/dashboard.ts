export type ProductCategory =
  | "Industrial Ethanol 96%"
  | "Industrial Ethanol 99.9%"
  | "Fuel-Grade Ethanol"
  | "Denatured Ethanol";

export type ProductionLine =
  | "Production Line A"
  | "Production Line B"
  | "Production Line C";

export type ProductionStatus = "Exceeding" | "On Target" | "Below Target" | "Maintenance";

export interface ProductionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  line: ProductionLine;
  product: ProductCategory;
  targetLitres: number;
  actualLitres: number;
  yieldPercent: number;
  downtimeMinutes: number;
  status: ProductionStatus;
  notes?: string;
}

export type OrderStatus =
  | "Pending"
  | "Processing"
  | "Ready for Dispatch"
  | "Dispatched"
  | "Delivered"
  | "Overdue";

export interface SalesOrder {
  id: string;
  orderDate: string; // YYYY-MM-DD
  customer: string;
  product: ProductCategory;
  quantityLitres: number;
  unitPricePkr: number;
  totalRevenuePkr: number;
  status: OrderStatus;
  expectedDeliveryDate: string; // YYYY-MM-DD
  actualDeliveryDate?: string;
}

export type InventoryStatus = "Healthy" | "Low" | "Critical";

export interface InventoryMovement {
  id: string;
  date: string;
  type: "Production Received" | "Order Dispatched" | "Adjustment";
  quantityLitres: number;
  reference: string;
}

export interface InventoryRecord {
  product: ProductCategory;
  openingStockLitres: number;
  productionReceivedLitres: number;
  quantityDispatchedLitres: number;
  closingStockLitres: number;
  minimumThresholdLitres: number;
  status: InventoryStatus;
  movements: InventoryMovement[];
}

export type InspectionResult = "Passed" | "Failed" | "Pending Review";

export interface QualityInspection {
  id: string;
  date: string; // YYYY-MM-DD
  product: ProductCategory;
  line: ProductionLine;
  purityPercent: number;
  moisturePercent: number;
  result: InspectionResult;
  inspector: string;
  notes?: string;
}

export type AlertSeverity = "Critical" | "Warning" | "Information";

export interface OperationalAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  contextDate: string;
  suggestedAction: string;
  targetRoute: "/production" | "/sales" | "/inventory" | "/quality";
  dismissible: boolean;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  activity: string;
  category: "Production" | "Sales" | "Inventory" | "Quality";
  relatedEntity: string;
  status: "Completed" | "Warning" | "Critical" | "Info";
  targetRoute: "/production" | "/sales" | "/inventory" | "/quality";
}

export type DatePreset = "today" | "7d" | "30d" | "90d" | "custom";

export interface DateRange {
  preset: DatePreset;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export interface MetricExplanation {
  title: string;
  what: string;
  calculation: string;
  why: string;
  example: string;
}
