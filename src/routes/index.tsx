import { useMemo } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Info,
  Lightbulb,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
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
import { StatusBadge } from "../components/bi/StatusBadge";
import { MetricInfoPopover } from "../components/bi/MetricInfoPopover";
import { useDashboard } from "../context/DashboardContext";
import { PRODUCTS, RECENT_ACTIVITY } from "../data/synthetic-data";
import {
  formatAxisDate,
  formatLitres,
  formatPercent,
  formatPkr,
  formatShortDate,
} from "../lib/formatters";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/")({
  component: OverviewPage,
});

const TOOLTIP_STYLE = {
  backgroundColor: "var(--popover)",
  borderColor: "var(--border)",
  borderRadius: "10px",
  fontSize: "12px",
  color: "var(--popover-foreground)",
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
};

function OverviewPage() {
  const navigate = useNavigate();
  const {
    dateRange,
    productionRecords,
    previousProductionRecords,
    salesOrders,
    previousSalesOrders,
    inventoryRecords,
    qualityInspections,
    alerts,
    dismissAlert,
  } = useDashboard();

  const totalActualProd = useMemo(
    () => productionRecords.reduce((s, r) => s + r.actualLitres, 0),
    [productionRecords]
  );
  const totalTargetProd = useMemo(
    () => productionRecords.reduce((s, r) => s + r.targetLitres, 0),
    [productionRecords]
  );
  const prevActualProd = useMemo(
    () => previousProductionRecords.reduce((s, r) => s + r.actualLitres, 0),
    [previousProductionRecords]
  );
  const prodChangePct =
    prevActualProd > 0 ? ((totalActualProd - prevActualProd) / prevActualProd) * 100 : 0;
  const prodEfficiencyPct =
    totalTargetProd > 0 ? (totalActualProd / totalTargetProd) * 100 : 0;

  const totalRevenue = useMemo(
    () => salesOrders.reduce((s, o) => s + o.totalRevenuePkr, 0),
    [salesOrders]
  );
  const prevRevenue = useMemo(
    () => previousSalesOrders.reduce((s, o) => s + o.totalRevenuePkr, 0),
    [previousSalesOrders]
  );
  const revenueChangePct =
    prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0;

  const totalInventory = useMemo(
    () => inventoryRecords.reduce((s, i) => s + i.closingStockLitres, 0),
    [inventoryRecords]
  );
  const lowOrCriticalCount = useMemo(
    () => inventoryRecords.filter((i) => i.status !== "Healthy").length,
    [inventoryRecords]
  );

  const pendingOrders = useMemo(
    () =>
      salesOrders.filter(
        (o) =>
          o.status === "Pending" ||
          o.status === "Processing" ||
          o.status === "Ready for Dispatch" ||
          o.status === "Overdue"
      ),
    [salesOrders]
  );
  const overdueOrdersCount = useMemo(
    () => salesOrders.filter((o) => o.status === "Overdue").length,
    [salesOrders]
  );

  const passedInspections = useMemo(
    () => qualityInspections.filter((q) => q.result === "Passed").length,
    [qualityInspections]
  );
  const qualityPassRate =
    qualityInspections.length > 0
      ? (passedInspections / qualityInspections.length) * 100
      : 100;

  const productionTrendData = useMemo(() => {
    const byDate = new Map<string, { date: string; actual: number; target: number }>();
    for (const r of productionRecords) {
      const existing = byDate.get(r.date) ?? { date: r.date, actual: 0, target: 0 };
      existing.actual += r.actualLitres;
      existing.target += r.targetLitres;
      byDate.set(r.date, existing);
    }
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [productionRecords]);

  const revenueTrendData = useMemo(() => {
    const byDate = new Map<string, { date: string; revenue: number }>();
    for (const o of salesOrders) {
      const existing = byDate.get(o.orderDate) ?? { date: o.orderDate, revenue: 0 };
      existing.revenue += o.totalRevenuePkr;
      byDate.set(o.orderDate, existing);
    }
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [salesOrders]);

  const productionByProduct = useMemo(() => {
    return PRODUCTS.map((product) => ({
      product: product.replace("Industrial Ethanol ", "Ind. "),
      actual: productionRecords
        .filter((r) => r.product === product)
        .reduce((s, r) => s + r.actualLitres, 0),
    })).sort((a, b) => b.actual - a.actual);
  }, [productionRecords]);

  return (
    <DashboardLayout title="Overview">
      <div className="space-y-4">
        {/* Compact Header + Alert Strip */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Operations snapshot ·{" "}
            <span className="font-medium text-foreground">
              {formatShortDate(dateRange.from)} – {formatShortDate(dateRange.to)}
            </span>
          </p>
        </div>

        {alerts.length > 0 && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {alerts.map((alert) => {
              const Icon =
                alert.severity === "Critical"
                  ? AlertCircle
                  : alert.severity === "Warning"
                    ? AlertTriangle
                    : Info;
              return (
                <div
                  key={alert.id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-xs",
                    alert.severity === "Critical"
                      ? "border-red-300 dark:border-red-800/80"
                      : alert.severity === "Warning"
                        ? "border-amber-300 dark:border-amber-800/80"
                        : "border-blue-200 dark:border-blue-900"
                  )}
                >
                  <Link
                    to={alert.targetRoute}
                    className="flex items-center gap-2 min-w-0 flex-1 hover:underline"
                  >
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        alert.severity === "Critical"
                          ? "text-destructive"
                          : alert.severity === "Warning"
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-blue-600 dark:text-blue-400"
                      )}
                    />
                    <span className="truncate font-medium text-foreground">{alert.title}</span>
                  </Link>
                  {alert.dismissible && (
                    <button
                      type="button"
                      onClick={() => dismissAlert(alert.id)}
                      className="text-muted-foreground hover:text-foreground shrink-0"
                      aria-label={`Dismiss ${alert.title}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 6 KPI Cards */}
        <section aria-label="Key Performance Indicators">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <KPICard
              title="Total Production"
              value={formatLitres(totalActualProd, true)}
              trendPercent={prodChangePct}
              comparison="vs prev. period"
              onClick={() => navigate({ to: "/production" })}
              explanation={{
                title: "Total Production",
                what: "Total ethanol produced across all three lines.",
                calculation: "Sum of actual litres produced in the selected period.",
                why: "Tracks plant output capacity.",
                example: `${formatLitres(totalActualProd)} vs ${formatLitres(totalTargetProd)} target.`,
              }}
            />
            <KPICard
              title="Sales Revenue"
              value={formatPkr(totalRevenue, true)}
              trendPercent={revenueChangePct}
              comparison="vs prev. period"
              onClick={() => navigate({ to: "/sales" })}
              explanation={{
                title: "Sales Revenue",
                what: "Gross order value in PKR.",
                calculation: "Sum of (Quantity × Unit Price) for all orders.",
                why: "Measures commercial momentum.",
                example: `${salesOrders.length} orders totaling ${formatPkr(totalRevenue)}.`,
              }}
            />
            <KPICard
              title="Efficiency"
              value={formatPercent(prodEfficiencyPct)}
              comparison={prodEfficiencyPct >= 95 ? "On target" : "Below 95%"}
              highlightTone={prodEfficiencyPct < 95 ? "warning" : "default"}
              onClick={() => navigate({ to: "/production" })}
              explanation={{
                title: "Production Efficiency",
                what: "Share of planned production target achieved.",
                calculation: "(Actual ÷ Target) × 100.",
                why: "Reveals schedule adherence.",
                example: `${formatPercent(prodEfficiencyPct)} achieved.`,
              }}
            />
            <KPICard
              title="Inventory"
              value={formatLitres(totalInventory, true)}
              comparison={lowOrCriticalCount > 0 ? `${lowOrCriticalCount} low` : "Healthy"}
              highlightTone={lowOrCriticalCount > 0 ? "warning" : "default"}
              onClick={() => navigate({ to: "/inventory" })}
              explanation={{
                title: "Inventory on Hand",
                what: "Total closing stock across all grades.",
                calculation: "Opening + Received − Dispatched.",
                why: "Prevents stockouts.",
                example: `${formatLitres(totalInventory)} available.`,
              }}
            />
            <KPICard
              title="Pending Orders"
              value={String(pendingOrders.length)}
              comparison={overdueOrdersCount > 0 ? `${overdueOrdersCount} overdue` : "On time"}
              highlightTone={overdueOrdersCount > 0 ? "critical" : "default"}
              onClick={() => navigate({ to: "/sales" })}
              explanation={{
                title: "Pending Orders",
                what: "Active orders not yet dispatched or delivered.",
                calculation: "Count of Pending, Processing, Ready, and Overdue orders.",
                why: "Highlights delivery bottlenecks.",
                example: `${pendingOrders.length} active (${overdueOrdersCount} overdue).`,
              }}
            />
            <KPICard
              title="Quality Pass"
              value={formatPercent(qualityPassRate)}
              comparison={`${passedInspections}/${qualityInspections.length} passed`}
              onClick={() => navigate({ to: "/quality" })}
              explanation={{
                title: "Quality Pass Rate",
                what: "Share of inspections meeting purity & moisture specs.",
                calculation: "(Passed ÷ Total Inspections) × 100.",
                why: "Protects batch consistency.",
                example: `${passedInspections} of ${qualityInspections.length} passed.`,
              }}
            />
          </div>
        </section>

        {/* Primary Charts */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard
            title="Production Output vs Target"
            subtitle="Daily litres produced across all lines"
            axisNote="Y-axis scaled to operational range."
            explanation={{
              title: "Production Output vs Target",
              what: "Compares daily actual output against planned target.",
              calculation: "Daily sum of Actual Litres vs Target Litres.",
              why: "Spots multi-day shortfalls early.",
              example: "Teal area below dashed line indicates a shortfall day.",
            }}
          >
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={productionTrendData}>
                <defs>
                  <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.5} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatAxisDate}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  width={40}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                  formatter={(value: number, name: string) => [
                    formatLitres(value),
                    name === "actual" ? "Actual" : "Target",
                  ]}
                  labelFormatter={(label) => formatShortDate(String(label))}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="#0F766E"
                  strokeWidth={2}
                  fill="url(#prodGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="target"
                  stroke="#172B4D"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Sales Revenue Trend"
            subtitle="Daily order value (PKR)"
            explanation={{
              title: "Sales Revenue Trend",
              what: "Daily customer order revenue.",
              calculation: "Daily sum of Quantity × Unit Price.",
              why: "Tracks commercial pacing.",
              example: "Hover any point for exact PKR value.",
            }}
          >
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={revenueTrendData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#172B4D" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#172B4D" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.5} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatAxisDate}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <YAxis
                  tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  width={42}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value: number) => [formatPkr(value), "Revenue"]}
                  labelFormatter={(label) => formatShortDate(String(label))}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#172B4D"
                  strokeWidth={2}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Bottom Compact Row: Product Mix + Inventory Health + Activity & Insights */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Production by Product */}
          <ChartCard
            title="Production by Grade"
            subtitle="Litres produced"
            explanation={{
              title: "Production by Grade",
              what: "Volume breakdown by ethanol grade.",
              calculation: "Sum of actual litres per product.",
              why: "Shows product mix balance.",
              example: "Hover any bar for exact volume.",
            }}
          >
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={productionByProduct} layout="vertical" margin={{ left: 8 }}>
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="product"
                  width={95}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.35 }}
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                  formatter={(value: number) => [formatLitres(value), "Volume"]}
                />
                <Bar dataKey="actual" fill="#0F766E" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Inventory Stock Health */}
          <section className="rounded-xl border border-border bg-card p-4 flex flex-col space-y-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <h3 className="font-heading text-sm font-semibold text-foreground">
                  Inventory Health
                </h3>
                <MetricInfoPopover
                  explanation={{
                    title: "Inventory Health",
                    what: "Closing stock vs minimum operating threshold.",
                    calculation: "Healthy (>125%), Low (100–125%), Critical (<100%).",
                    why: "Prevents stockouts.",
                    example: "Industrial Ethanol 99.9% is near its 32k L threshold.",
                  }}
                />
              </div>
              <Link
                to="/inventory"
                className="text-xs font-semibold text-secondary-foreground hover:underline"
              >
                Manage
              </Link>
            </div>
            <div className="space-y-3">
              {inventoryRecords.map((item) => {
                const ratio = Math.min(
                  100,
                  Math.round((item.closingStockLitres / (item.minimumThresholdLitres * 1.8)) * 100)
                );
                return (
                  <div key={item.product} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground truncate">{item.product}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          item.status === "Critical"
                            ? "bg-destructive"
                            : item.status === "Low"
                              ? "bg-amber-500"
                              : "bg-emerald-600"
                        )}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Compact Recent Activity + Decision Insights */}
          <section className="rounded-xl border border-border bg-card p-4 flex flex-col space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Recent Activity &amp; Decisions
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                <Lightbulb className="h-3 w-3 text-secondary-foreground" />
                Demo Insights
              </span>
            </div>
            <div className="divide-y divide-border/60 text-xs">
              {RECENT_ACTIVITY.slice(0, 4).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => navigate({ to: act.targetRoute })}
                  className="w-full flex items-center justify-between gap-2 py-2 text-left hover:bg-muted/40 rounded px-1 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">{act.activity}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {act.timestamp} · {act.relatedEntity}
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
