import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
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
import { PRODUCTION_LINES, PRODUCTS } from "../data/synthetic-data";
import { formatPercent, formatShortDate } from "../lib/formatters";
import type { QualityInspection } from "../types/dashboard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

export const Route = createFileRoute("/quality")({
  component: QualityPage,
});

function QualityPage() {
  const { qualityInspections, resetGlobalFilters } = useDashboard();
  const [productFilter, setProductFilter] = useState("all");
  const [lineFilter, setLineFilter] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [selectedInspection, setSelectedInspection] = useState<QualityInspection | null>(null);

  const filtered = useMemo(() => {
    return qualityInspections.filter((q) => {
      if (productFilter !== "all" && q.product !== productFilter) return false;
      if (lineFilter !== "all" && q.line !== lineFilter) return false;
      if (resultFilter !== "all" && q.result !== resultFilter) return false;
      return true;
    });
  }, [qualityInspections, productFilter, lineFilter, resultFilter]);

  const passedCount = useMemo(
    () => filtered.filter((q) => q.result === "Passed").length,
    [filtered]
  );
  const failedCount = useMemo(
    () => filtered.filter((q) => q.result === "Failed").length,
    [filtered]
  );
  const passRate = filtered.length > 0 ? (passedCount / filtered.length) * 100 : 100;

  const byProduct = useMemo(() => {
    return PRODUCTS.map((p) => {
      const rows = filtered.filter((q) => q.product === p);
      const passed = rows.filter((q) => q.result === "Passed").length;
      return {
        product: p.replace("Industrial Ethanol ", "Ind. "),
        passRate: rows.length > 0 ? Number(((passed / rows.length) * 100).toFixed(1)) : 100,
      };
    });
  }, [filtered]);

  const columns: ColumnDef<QualityInspection>[] = [
    {
      key: "id",
      header: "Inspection ID",
      sortValue: (q) => q.id,
      render: (q) => <span className="font-medium text-foreground">{q.id}</span>,
    },
    {
      key: "date",
      header: "Date",
      sortValue: (q) => q.date,
      render: (q) => formatShortDate(q.date),
    },
    {
      key: "product",
      header: "Product",
      sortValue: (q) => q.product,
      render: (q) => q.product,
    },
    {
      key: "line",
      header: "Production Line",
      sortValue: (q) => q.line,
      render: (q) => q.line,
    },
    {
      key: "purity",
      header: "Purity",
      align: "right",
      sortValue: (q) => q.purityPercent,
      render: (q) => formatPercent(q.purityPercent, 2),
    },
    {
      key: "moisture",
      header: "Moisture",
      align: "right",
      sortValue: (q) => q.moisturePercent,
      render: (q) => formatPercent(q.moisturePercent, 2),
    },
    {
      key: "result",
      header: "Result",
      sortValue: (q) => q.result,
      render: (q) => <StatusBadge status={q.result} />,
    },
    {
      key: "inspector",
      header: "Inspector",
      sortValue: (q) => q.inspector,
      render: (q) => q.inspector,
    },
  ];

  return (
    <DashboardLayout title="Quality Control">
      <div className="space-y-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Quality Control
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Monitor product quality, inspection results, and quality exceptions.
            </p>
          </div>
          <span className="text-[11px] text-muted-foreground">
            Note: Quality thresholds shown are synthetic demo assumptions, not regulatory standards.
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <KPICard
            title="Total Inspections"
            value={String(filtered.length)}
            explanation={{
              title: "Total Inspections",
              what: "Number of batch quality inspections completed in the selected period.",
              calculation: "Count of filtered quality inspection records.",
              why: "Tracks lab coverage across production batches.",
              example: `${filtered.length} inspections logged.`,
            }}
          />
          <KPICard
            title="Passed Inspections"
            value={String(passedCount)}
            explanation={{
              title: "Passed Inspections",
              what: "Inspections meeting demo purity and moisture limits.",
              calculation: "Count of inspections with result Passed.",
              why: "Confirms batch release readiness.",
              example: `${passedCount} passed.`,
            }}
          />
          <KPICard
            title="Failed Inspections"
            value={String(failedCount)}
            highlightTone={failedCount > 0 ? "critical" : "default"}
            explanation={{
              title: "Failed Inspections",
              what: "Batches that failed demo quality specifications.",
              calculation: "Count of inspections with result Failed.",
              why: "Requires quarantine and root-cause investigation.",
              example: `${failedCount} failed.`,
            }}
          />
          <KPICard
            title="Quality Pass Rate"
            value={formatPercent(passRate)}
            explanation={{
              title: "Quality Pass Rate",
              what: "Percentage of inspections that passed.",
              calculation: "(Passed Inspections ÷ Total Inspections) × 100.",
              why: "Core indicator of process stability.",
              example: `${formatPercent(passRate)} pass rate.`,
            }}
          />
        </div>

        <ChartCard
          title="Quality Pass Rate by Product"
          subtitle="Percentage of passed inspections per ethanol grade"
          axisNote="Y-axis starts at 75% to highlight subtle pass-rate differences."
          explanation={{
            title: "Pass Rate by Product",
            what: "Compares quality pass rates across the four product categories.",
            calculation: "(Passed ÷ Total) × 100 per product.",
            why: "Identifies which grade experiences more quality exceptions.",
            example: "Hover any bar to see exact pass rate.",
          }}
        >
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={byProduct}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="product" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
              <YAxis
                domain={[75, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                width={44}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)", opacity: 0.35 }}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: "10px",
                  fontSize: "12px",
                  color: "var(--popover-foreground)",
                }}
                formatter={(v: number) => [`${v}%`, "Pass Rate"]}
              />
              <Bar dataKey="passRate" fill="#0F766E" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(q) => q.id}
          searchPlaceholder="Search by ID, product, or inspector..."
          searchFilter={(q, query) =>
            q.id.toLowerCase().includes(query) ||
            q.product.toLowerCase().includes(query) ||
            q.inspector.toLowerCase().includes(query)
          }
          onRowClick={setSelectedInspection}
          onResetFilters={() => {
            setProductFilter("all");
            setLineFilter("all");
            setResultFilter("all");
            resetGlobalFilters();
          }}
          toolbarExtra={
            <>
              <Select value={productFilter} onValueChange={setProductFilter}>
                <SelectTrigger className="h-8 w-44 text-xs">
                  <SelectValue placeholder="All Products" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Products</SelectItem>
                  {PRODUCTS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={lineFilter} onValueChange={setLineFilter}>
                <SelectTrigger className="h-8 w-40 text-xs">
                  <SelectValue placeholder="All Lines" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Lines</SelectItem>
                  {PRODUCTION_LINES.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={resultFilter} onValueChange={setResultFilter}>
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue placeholder="All Results" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Results</SelectItem>
                  <SelectItem value="Passed">Passed</SelectItem>
                  <SelectItem value="Failed">Failed</SelectItem>
                  <SelectItem value="Pending Review">Pending Review</SelectItem>
                </SelectContent>
              </Select>
            </>
          }
        />

        <DetailDrawer
          open={!!selectedInspection}
          onOpenChange={(open) => !open && setSelectedInspection(null)}
          title={selectedInspection ? `Inspection ${selectedInspection.id}` : ""}
          subtitle={
            selectedInspection
              ? `${formatShortDate(selectedInspection.date)} · ${selectedInspection.line}`
              : undefined
          }
        >
          {selectedInspection && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Result</span>
                <StatusBadge status={selectedInspection.result} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Product</span>
                <span className="font-medium">{selectedInspection.product}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Purity</span>
                <span className="tabular-nums">
                  {formatPercent(selectedInspection.purityPercent, 2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Moisture</span>
                <span className="tabular-nums">
                  {formatPercent(selectedInspection.moisturePercent, 2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Inspector</span>
                <span>{selectedInspection.inspector}</span>
              </div>
              {selectedInspection.notes && (
                <div className="rounded-lg bg-muted p-3 text-muted-foreground">
                  <span className="font-semibold text-foreground block mb-1">Lab Notes</span>
                  {selectedInspection.notes}
                </div>
              )}
            </div>
          )}
        </DetailDrawer>
      </div>
    </DashboardLayout>
  );
}
