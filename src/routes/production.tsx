import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import {
  formatAxisDate,
  formatLitres,
  formatMinutes,
  formatPercent,
  formatShortDate,
} from "../lib/formatters";
import type { ProductionRecord } from "../types/dashboard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

export const Route = createFileRoute("/production")({
  component: ProductionPage,
});

function ProductionPage() {
  const { productionRecords, resetGlobalFilters } = useDashboard();
  const [lineFilter, setLineFilter] = useState<string>("all");
  const [productFilter, setProductFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedRecord, setSelectedRecord] = useState<ProductionRecord | null>(null);

  const filtered = useMemo(() => {
    return productionRecords.filter((r) => {
      if (lineFilter !== "all" && r.line !== lineFilter) return false;
      if (productFilter !== "all" && r.product !== productFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [productionRecords, lineFilter, productFilter, statusFilter]);

  const totalActual = useMemo(
    () => filtered.reduce((s, r) => s + r.actualLitres, 0),
    [filtered]
  );
  const totalTarget = useMemo(
    () => filtered.reduce((s, r) => s + r.targetLitres, 0),
    [filtered]
  );
  const achievement = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;
  const avgYield =
    filtered.length > 0
      ? filtered.reduce((s, r) => s + r.yieldPercent, 0) / filtered.length
      : 0;
  const totalDowntime = useMemo(
    () => filtered.reduce((s, r) => s + r.downtimeMinutes, 0),
    [filtered]
  );

  const trendData = useMemo(() => {
    const map = new Map<string, { date: string; actual: number; target: number }>();
    for (const r of filtered) {
      const cur = map.get(r.date) ?? { date: r.date, actual: 0, target: 0 };
      cur.actual += r.actualLitres;
      cur.target += r.targetLitres;
      map.set(r.date, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [filtered]);

  const byLine = useMemo(() => {
    return PRODUCTION_LINES.map((line) => {
      const rows = filtered.filter((r) => r.line === line);
      return {
        line: line.replace("Production ", ""),
        actual: rows.reduce((s, r) => s + r.actualLitres, 0),
        target: rows.reduce((s, r) => s + r.targetLitres, 0),
        downtime: rows.reduce((s, r) => s + r.downtimeMinutes, 0),
      };
    });
  }, [filtered]);

  const columns: ColumnDef<ProductionRecord>[] = [
    {
      key: "date",
      header: "Date",
      sortValue: (r) => r.date,
      render: (r) => formatShortDate(r.date),
    },
    {
      key: "id",
      header: "Production ID",
      sortValue: (r) => r.id,
      render: (r) => <span className="font-medium text-foreground">{r.id}</span>,
    },
    {
      key: "line",
      header: "Line",
      sortValue: (r) => r.line,
      render: (r) => r.line,
    },
    {
      key: "product",
      header: "Product",
      sortValue: (r) => r.product,
      render: (r) => r.product,
    },
    {
      key: "target",
      header: "Target",
      align: "right",
      sortValue: (r) => r.targetLitres,
      render: (r) => formatLitres(r.targetLitres),
    },
    {
      key: "actual",
      header: "Actual",
      align: "right",
      sortValue: (r) => r.actualLitres,
      render: (r) => <span className="font-medium">{formatLitres(r.actualLitres)}</span>,
    },
    {
      key: "variance",
      header: "Variance",
      align: "right",
      sortValue: (r) => r.actualLitres - r.targetLitres,
      render: (r) => {
        const diff = r.actualLitres - r.targetLitres;
        return (
          <span
            className={
              diff >= 0
                ? "text-emerald-700 dark:text-emerald-400 font-medium"
                : "text-red-700 dark:text-red-400 font-medium"
            }
          >
            {diff >= 0 ? "+" : ""}
            {formatLitres(diff)}
          </span>
        );
      },
    },
    {
      key: "yield",
      header: "Yield",
      align: "right",
      sortValue: (r) => r.yieldPercent,
      render: (r) => formatPercent(r.yieldPercent),
    },
    {
      key: "downtime",
      header: "Downtime",
      align: "right",
      sortValue: (r) => r.downtimeMinutes,
      render: (r) => formatMinutes(r.downtimeMinutes),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <DashboardLayout title="Production Performance">
      <div className="space-y-6">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Production Performance
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor output, targets, production efficiency, and operational performance.
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          <KPICard
            title="Total Production"
            value={formatLitres(totalActual, true)}
            explanation={{
              title: "Total Production",
              what: "Total actual ethanol output for the filtered production records.",
              calculation: "Sum of Actual Litres across selected lines and dates.",
              why: "Measures overall plant throughput.",
              example: `${formatLitres(totalActual)} produced across ${filtered.length} runs.`,
            }}
          />
          <KPICard
            title="Planned Production"
            value={formatLitres(totalTarget, true)}
            explanation={{
              title: "Planned Production",
              what: "Scheduled production target for the selected period.",
              calculation: "Sum of Target Litres across selected lines and dates.",
              why: "Establishes the baseline for schedule adherence.",
              example: `Target is ${formatLitres(totalTarget)}.`,
            }}
          />
          <KPICard
            title="Target Achievement"
            value={formatPercent(achievement)}
            highlightTone={achievement < 95 ? "warning" : "default"}
            explanation={{
              title: "Target Achievement",
              what: "Percentage of planned production achieved.",
              calculation: "(Total Actual ÷ Total Planned) × 100.",
              why: "Highlights production shortfalls immediately.",
              example: `${formatPercent(achievement)} achieved.`,
            }}
          />
          <KPICard
            title="Average Yield"
            value={formatPercent(avgYield)}
            explanation={{
              title: "Average Yield",
              what: "Mean distillation conversion yield across runs.",
              calculation: "Average of Yield % across filtered records.",
              why: "Tracks raw feedstock efficiency.",
              example: `Average yield is ${formatPercent(avgYield)}.`,
            }}
          />
          <KPICard
            title="Total Downtime"
            value={formatMinutes(totalDowntime)}
            explanation={{
              title: "Total Downtime",
              what: "Cumulative unplanned and scheduled stoppage time.",
              calculation: "Sum of Downtime Minutes across filtered runs.",
              why: "Identifies maintenance bottlenecks.",
              example: `${formatMinutes(totalDowntime)} recorded.`,
            }}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartCard
            title="Actual vs Target Production Trend"
            subtitle="Daily output comparison (Litres)"
            explanation={{
              title: "Actual vs Target Trend",
              what: "Daily comparison of actual output vs planned target.",
              calculation: "Daily sum of Actual Litres and Target Litres.",
              why: "Shows when and where production fell behind.",
              example: "Teal line below dashed navy line indicates a shortfall day.",
            }}
          >
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatAxisDate}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  width={44}
                />
                <Tooltip
                  formatter={(v: number, name: string) => [
                    formatLitres(v),
                    name === "actual" ? "Actual" : "Target",
                  ]}
                  labelFormatter={(l) => formatShortDate(String(l))}
                />
                <Legend />
                <Line type="monotone" dataKey="actual" name="Actual" stroke="#0F766E" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="target" name="Target" stroke="#172B4D" strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Production & Downtime by Line"
            subtitle="Comparison across Production Lines A, B, and C"
            explanation={{
              title: "Production by Line",
              what: "Compares actual vs target output for each production line.",
              calculation: "Sum of Actual and Target Litres grouped by line.",
              why: "Pinpoints which line is underperforming.",
              example: "Line B shows lower output relative to target.",
            }}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byLine}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="line" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                <YAxis
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  width={44}
                />
                <Tooltip formatter={(v: number) => formatLitres(v)} />
                <Legend />
                <Bar dataKey="actual" name="Actual (L)" fill="#0F766E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="target" name="Target (L)" fill="#172B4D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Table */}
        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search by ID, line, or product..."
          searchFilter={(r, q) =>
            r.id.toLowerCase().includes(q) ||
            r.line.toLowerCase().includes(q) ||
            r.product.toLowerCase().includes(q)
          }
          onRowClick={setSelectedRecord}
          onResetFilters={() => {
            setLineFilter("all");
            setProductFilter("all");
            setStatusFilter("all");
            resetGlobalFilters();
          }}
          toolbarExtra={
            <>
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

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Exceeding">Exceeding</SelectItem>
                  <SelectItem value="On Target">On Target</SelectItem>
                  <SelectItem value="Below Target">Below Target</SelectItem>
                  <SelectItem value="Maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </>
          }
        />

        <DetailDrawer
          open={!!selectedRecord}
          onOpenChange={(open) => !open && setSelectedRecord(null)}
          title={selectedRecord ? `Production Run ${selectedRecord.id}` : ""}
          subtitle={
            selectedRecord
              ? `${formatShortDate(selectedRecord.date)} · ${selectedRecord.line}`
              : undefined
          }
        >
          {selectedRecord && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Status</span>
                <StatusBadge status={selectedRecord.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Product</span>
                <span className="font-medium">{selectedRecord.product}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Target Quantity</span>
                <span className="tabular-nums">{formatLitres(selectedRecord.targetLitres)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Actual Quantity</span>
                <span className="font-semibold tabular-nums">
                  {formatLitres(selectedRecord.actualLitres)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Yield</span>
                <span className="tabular-nums">{formatPercent(selectedRecord.yieldPercent)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Downtime</span>
                <span className="tabular-nums">{formatMinutes(selectedRecord.downtimeMinutes)}</span>
              </div>
              {selectedRecord.notes && (
                <div className="rounded-lg bg-muted p-3 text-muted-foreground">
                  <span className="font-semibold text-foreground block mb-1">Operational Note</span>
                  {selectedRecord.notes}
                </div>
              )}
            </div>
          )}
        </DetailDrawer>
      </div>
    </DashboardLayout>
  );
}
