import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardLayout } from "../components/layout/DashboardLayout";
import { KPICard } from "../components/bi/KPICard";
import { ChartCard } from "../components/bi/ChartCard";
import { DataTable, type ColumnDef } from "../components/bi/DataTable";
import { StatusBadge } from "../components/bi/StatusBadge";
import { DetailDrawer } from "../components/bi/DetailDrawer";
import { useDashboard } from "../context/DashboardContext";
import { formatLitres, formatShortDate } from "../lib/formatters";
import type { InventoryRecord } from "../types/dashboard";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";

export const Route = createFileRoute("/inventory")({
  component: InventoryPage,
});

function InventoryPage() {
  const { inventoryRecords, updateInventoryThreshold } = useDashboard();
  const [selectedItem, setSelectedItem] = useState<InventoryRecord | null>(null);
  const [thresholdInput, setThresholdInput] = useState<string>("");

  const totalInventory = useMemo(
    () => inventoryRecords.reduce((s, r) => s + r.closingStockLitres, 0),
    [inventoryRecords]
  );
  const lowCount = useMemo(
    () => inventoryRecords.filter((r) => r.status === "Low").length,
    [inventoryRecords]
  );
  const criticalCount = useMemo(
    () => inventoryRecords.filter((r) => r.status === "Critical").length,
    [inventoryRecords]
  );

  const chartData = useMemo(
    () =>
      inventoryRecords.map((r) => ({
        product: r.product.replace("Industrial Ethanol ", "Ind. "),
        closing: r.closingStockLitres,
        threshold: r.minimumThresholdLitres,
      })),
    [inventoryRecords]
  );

  const openDrawer = (item: InventoryRecord) => {
    setSelectedItem(item);
    setThresholdInput(String(item.minimumThresholdLitres));
  };

  const columns: ColumnDef<InventoryRecord>[] = [
    {
      key: "product",
      header: "Product",
      sortValue: (r) => r.product,
      render: (r) => <span className="font-medium text-foreground">{r.product}</span>,
    },
    {
      key: "opening",
      header: "Opening Stock",
      align: "right",
      sortValue: (r) => r.openingStockLitres,
      render: (r) => formatLitres(r.openingStockLitres),
    },
    {
      key: "received",
      header: "Production Received",
      align: "right",
      sortValue: (r) => r.productionReceivedLitres,
      render: (r) => formatLitres(r.productionReceivedLitres),
    },
    {
      key: "dispatched",
      header: "Quantity Dispatched",
      align: "right",
      sortValue: (r) => r.quantityDispatchedLitres,
      render: (r) => formatLitres(r.quantityDispatchedLitres),
    },
    {
      key: "closing",
      header: "Closing Stock",
      align: "right",
      sortValue: (r) => r.closingStockLitres,
      render: (r) => <span className="font-semibold">{formatLitres(r.closingStockLitres)}</span>,
    },
    {
      key: "threshold",
      header: "Min. Threshold",
      align: "right",
      sortValue: (r) => r.minimumThresholdLitres,
      render: (r) => formatLitres(r.minimumThresholdLitres),
    },
    {
      key: "status",
      header: "Stock Status",
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <DashboardLayout title="Inventory Management">
      <div className="space-y-6">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Inventory Management
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor stock availability, replenishment requirements, and inventory movement.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <KPICard
            title="Total Inventory"
            value={formatLitres(totalInventory, true)}
            explanation={{
              title: "Total Inventory",
              what: "Combined closing stock across all four ethanol grades.",
              calculation: "Opening Stock + Production Received − Quantity Dispatched.",
              why: "Tracks total working inventory.",
              example: `${formatLitres(totalInventory)} available.`,
            }}
          />
          <KPICard
            title="Product Categories"
            value={String(inventoryRecords.length)}
            explanation={{
              title: "Product Categories",
              what: "Number of active ethanol grades tracked in inventory.",
              calculation: "Count of distinct product lines.",
              why: "Ensures full visibility across grades.",
              example: "4 ethanol grades tracked.",
            }}
          />
          <KPICard
            title="Low Stock Items"
            value={String(lowCount)}
            highlightTone={lowCount > 0 ? "warning" : "default"}
            explanation={{
              title: "Low Stock Items",
              what: "Products within 125% of their minimum operating threshold.",
              calculation: "Count where Closing Stock <= 1.25 × Minimum Threshold.",
              why: "Provides early warning before a stockout occurs.",
              example: `${lowCount} product(s) currently in Low status.`,
            }}
          />
          <KPICard
            title="Critical Stock Items"
            value={String(criticalCount)}
            highlightTone={criticalCount > 0 ? "critical" : "default"}
            explanation={{
              title: "Critical Stock Items",
              what: "Products that have fallen below their minimum threshold.",
              calculation: "Count where Closing Stock < Minimum Threshold.",
              why: "Requires immediate production or procurement action.",
              example: `${criticalCount} product(s) in Critical status.`,
            }}
          />
        </div>

        <ChartCard
          title="Closing Stock vs Minimum Threshold by Product"
          subtitle="Click any row in the table below to inspect stock movements or adjust demo thresholds"
          explanation={{
            title: "Stock vs Threshold",
            what: "Compares current closing stock against configured minimum thresholds.",
            calculation: "Closing Stock (Litres) vs Minimum Threshold (Litres).",
            why: "Visually highlights which grades need replenishment.",
            example: "Industrial Ethanol 99.9% is close to its 32,000 L threshold.",
          }}
        >
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="product" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
              <YAxis
                tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                width={44}
              />
              <Tooltip formatter={(v: number) => formatLitres(v)} />
              <Legend />
              <Bar dataKey="closing" name="Closing Stock (L)" fill="#0F766E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="threshold" name="Min. Threshold (L)" fill="#D97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <DataTable
          data={inventoryRecords}
          columns={columns}
          keyExtractor={(r) => r.product}
          searchPlaceholder="Search product..."
          searchFilter={(r, q) => r.product.toLowerCase().includes(q)}
          onRowClick={openDrawer}
        />

        <DetailDrawer
          open={!!selectedItem}
          onOpenChange={(open) => !open && setSelectedItem(null)}
          title={selectedItem?.product ?? ""}
          subtitle="Stock balance, configurable threshold, and recent movements"
        >
          {selectedItem && (
            <div className="space-y-5 text-xs">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Current Status</span>
                <StatusBadge status={selectedItem.status} />
              </div>

              <div className="space-y-2 rounded-lg border border-border p-3">
                <Label htmlFor="threshold-input" className="text-xs font-semibold">
                  Configure Minimum Threshold (Demo)
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="threshold-input"
                    type="number"
                    min={1000}
                    step={1000}
                    value={thresholdInput}
                    onChange={(e) => setThresholdInput(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => {
                      const val = Number(thresholdInput);
                      if (!Number.isNaN(val) && val >= 1000) {
                        updateInventoryThreshold(selectedItem.product, val);
                        setSelectedItem(null);
                      }
                    }}
                  >
                    Save
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-foreground">Recent Stock Movements</h4>
                <div className="divide-y divide-border rounded-lg border border-border">
                  {selectedItem.movements.map((m) => (
                    <div key={m.id} className="flex items-center justify-between p-2.5">
                      <div>
                        <p className="font-medium text-foreground">{m.type}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatShortDate(m.date)} · {m.reference}
                        </p>
                      </div>
                      <span
                        className={
                          m.quantityLitres >= 0
                            ? "font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums"
                            : "font-semibold text-amber-700 dark:text-amber-400 tabular-nums"
                        }
                      >
                        {m.quantityLitres >= 0 ? "+" : ""}
                        {formatLitres(m.quantityLitres)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DetailDrawer>
      </div>
    </DashboardLayout>
  );
}
