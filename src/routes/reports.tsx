import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { DashboardLayout } from "../components/layout/DashboardLayout";
import { useDashboard } from "../context/DashboardContext";
import { Button } from "../components/ui/button";
import {
  exportToCsv,
  formatLitres,
  formatPercent,
  formatPkr,
  formatShortDate,
} from "../lib/formatters";

export const Route = createFileRoute("/reports")({
  component: ReportsPage,
});

function ReportsPage() {
  const {
    dateRange,
    productionRecords,
    salesOrders,
    inventoryRecords,
    qualityInspections,
  } = useDashboard();

  const totalProd = productionRecords.reduce((s, r) => s + r.actualLitres, 0);
  const totalTarget = productionRecords.reduce((s, r) => s + r.targetLitres, 0);
  const totalRev = salesOrders.reduce((s, o) => s + o.totalRevenuePkr, 0);
  const totalInv = inventoryRecords.reduce((s, i) => s + i.closingStockLitres, 0);
  const passedQc = qualityInspections.filter((q) => q.result === "Passed").length;
  const qcRate = qualityInspections.length > 0 ? (passedQc / qualityInspections.length) * 100 : 100;

  return (
    <DashboardLayout title="Reports & Exports">
      <div className="space-y-6">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Reports &amp; Exports
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate operational summaries and export filtered synthetic datasets as CSV for{" "}
            <span className="font-medium text-foreground">
              {formatShortDate(dateRange.from)} – {formatShortDate(dateRange.to)}
            </span>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Production Summary */}
          <div className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Production Summary
              </h3>
              <p className="text-xs text-muted-foreground">
                {productionRecords.length} production runs · {formatLitres(totalProd)} produced vs{" "}
                {formatLitres(totalTarget)} planned (
                {formatPercent(totalTarget > 0 ? (totalProd / totalTarget) * 100 : 0)}).
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-fit text-xs"
              onClick={() =>
                exportToCsv(
                  `northstar-production-${dateRange.from}-to-${dateRange.to}.csv`,
                  productionRecords.map((r) => ({
                    ID: r.id,
                    Date: r.date,
                    Line: r.line,
                    Product: r.product,
                    TargetLitres: r.targetLitres,
                    ActualLitres: r.actualLitres,
                    YieldPercent: r.yieldPercent,
                    DowntimeMinutes: r.downtimeMinutes,
                    Status: r.status,
                  }))
                )
              }
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export Production CSV
            </Button>
          </div>

          {/* Sales Summary */}
          <div className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Sales &amp; Orders Summary
              </h3>
              <p className="text-xs text-muted-foreground">
                {salesOrders.length} customer orders · {formatPkr(totalRev)} total revenue.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-fit text-xs"
              onClick={() =>
                exportToCsv(
                  `northstar-sales-${dateRange.from}-to-${dateRange.to}.csv`,
                  salesOrders.map((o) => ({
                    OrderID: o.id,
                    OrderDate: o.orderDate,
                    Customer: o.customer,
                    Product: o.product,
                    QuantityLitres: o.quantityLitres,
                    UnitPricePKR: o.unitPricePkr,
                    TotalRevenuePKR: o.totalRevenuePkr,
                    Status: o.status,
                    ExpectedDelivery: o.expectedDeliveryDate,
                  }))
                )
              }
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export Sales CSV
            </Button>
          </div>

          {/* Inventory Summary */}
          <div className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Inventory Summary
              </h3>
              <p className="text-xs text-muted-foreground">
                {inventoryRecords.length} product grades · {formatLitres(totalInv)} total closing
                stock on hand.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-fit text-xs"
              onClick={() =>
                exportToCsv(
                  `northstar-inventory-${dateRange.to}.csv`,
                  inventoryRecords.map((i) => ({
                    Product: i.product,
                    OpeningStockLitres: i.openingStockLitres,
                    ProductionReceivedLitres: i.productionReceivedLitres,
                    QuantityDispatchedLitres: i.quantityDispatchedLitres,
                    ClosingStockLitres: i.closingStockLitres,
                    MinimumThresholdLitres: i.minimumThresholdLitres,
                    Status: i.status,
                  }))
                )
              }
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export Inventory CSV
            </Button>
          </div>

          {/* Quality Summary */}
          <div className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Quality Control Summary
              </h3>
              <p className="text-xs text-muted-foreground">
                {qualityInspections.length} inspections · {formatPercent(qcRate)} pass rate.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-fit text-xs"
              onClick={() =>
                exportToCsv(
                  `northstar-quality-${dateRange.from}-to-${dateRange.to}.csv`,
                  qualityInspections.map((q) => ({
                    InspectionID: q.id,
                    Date: q.date,
                    Product: q.product,
                    Line: q.line,
                    PurityPercent: q.purityPercent,
                    MoisturePercent: q.moisturePercent,
                    Result: q.result,
                    Inspector: q.inspector,
                  }))
                )
              }
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export Quality CSV
            </Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
