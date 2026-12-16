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
import { CUSTOMERS, PRODUCTS } from "../data/synthetic-data";
import { formatLitres, formatPkr, formatShortDate } from "../lib/formatters";
import type { SalesOrder } from "../types/dashboard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

export const Route = createFileRoute("/sales")({
  component: SalesPage,
});

function SalesPage() {
  const { salesOrders, resetGlobalFilters } = useDashboard();
  const [customerFilter, setCustomerFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);

  const filtered = useMemo(() => {
    return salesOrders.filter((o) => {
      if (customerFilter !== "all" && o.customer !== customerFilter) return false;
      if (productFilter !== "all" && o.product !== productFilter) return false;
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      return true;
    });
  }, [salesOrders, customerFilter, productFilter, statusFilter]);

  const totalRevenue = useMemo(
    () => filtered.reduce((s, o) => s + o.totalRevenuePkr, 0),
    [filtered]
  );
  const avgOrderValue = filtered.length > 0 ? totalRevenue / filtered.length : 0;
  const fulfilledCount = useMemo(
    () => filtered.filter((o) => o.status === "Delivered" || o.status === "Dispatched").length,
    [filtered]
  );
  const pendingCount = useMemo(
    () =>
      filtered.filter(
        (o) =>
          o.status === "Pending" ||
          o.status === "Processing" ||
          o.status === "Ready for Dispatch"
      ).length,
    [filtered]
  );
  const overdueCount = useMemo(
    () => filtered.filter((o) => o.status === "Overdue").length,
    [filtered]
  );

  const revenueByProduct = useMemo(() => {
    return PRODUCTS.map((p) => ({
      product: p.replace("Industrial Ethanol ", "Ind. "),
      revenue: filtered
        .filter((o) => o.product === p)
        .reduce((s, o) => s + o.totalRevenuePkr, 0),
    }));
  }, [filtered]);

  const revenueByCustomer = useMemo(() => {
    return CUSTOMERS.map((c) => ({
      customer: c.split(" ")[0],
      revenue: filtered
        .filter((o) => o.customer === c)
        .reduce((s, o) => s + o.totalRevenuePkr, 0),
    })).sort((a, b) => b.revenue - a.revenue);
  }, [filtered]);

  const columns: ColumnDef<SalesOrder>[] = [
    {
      key: "id",
      header: "Order ID",
      sortValue: (o) => o.id,
      render: (o) => <span className="font-medium text-foreground">{o.id}</span>,
    },
    {
      key: "orderDate",
      header: "Order Date",
      sortValue: (o) => o.orderDate,
      render: (o) => formatShortDate(o.orderDate),
    },
    {
      key: "customer",
      header: "Customer",
      sortValue: (o) => o.customer,
      render: (o) => o.customer,
    },
    {
      key: "product",
      header: "Product",
      sortValue: (o) => o.product,
      render: (o) => o.product,
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      sortValue: (o) => o.quantityLitres,
      render: (o) => formatLitres(o.quantityLitres),
    },
    {
      key: "revenue",
      header: "Revenue",
      align: "right",
      sortValue: (o) => o.totalRevenuePkr,
      render: (o) => <span className="font-medium">{formatPkr(o.totalRevenuePkr)}</span>,
    },
    {
      key: "delivery",
      header: "Expected Delivery",
      sortValue: (o) => o.expectedDeliveryDate,
      render: (o) => formatShortDate(o.expectedDeliveryDate),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (o) => o.status,
      render: (o) => <StatusBadge status={o.status} />,
    },
  ];

  return (
    <DashboardLayout title="Sales & Orders">
      <div className="space-y-6">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Sales &amp; Orders
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track revenue, customer orders, fulfillment, and delivery performance.
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
          <KPICard
            title="Total Revenue"
            value={formatPkr(totalRevenue, true)}
            explanation={{
              title: "Total Revenue",
              what: "Gross order value in PKR for filtered orders.",
              calculation: "Sum of (Quantity × Unit Price) across filtered orders.",
              why: "Tracks commercial performance.",
              example: `${formatPkr(totalRevenue)} across ${filtered.length} orders.`,
            }}
          />
          <KPICard
            title="Total Orders"
            value={String(filtered.length)}
            explanation={{
              title: "Total Orders",
              what: "Number of customer orders in the active period.",
              calculation: "Count of filtered sales orders.",
              why: "Measures order volume.",
              example: `${filtered.length} orders recorded.`,
            }}
          />
          <KPICard
            title="Avg. Order Value"
            value={formatPkr(avgOrderValue, true)}
            explanation={{
              title: "Average Order Value",
              what: "Mean revenue per customer order.",
              calculation: "Total Revenue ÷ Total Orders.",
              why: "Indicates order sizing trends.",
              example: `${formatPkr(avgOrderValue)} average per order.`,
            }}
          />
          <KPICard
            title="Fulfilled Orders"
            value={String(fulfilledCount)}
            explanation={{
              title: "Fulfilled Orders",
              what: "Orders that are Dispatched or Delivered.",
              calculation: "Count of orders with status Dispatched or Delivered.",
              why: "Tracks fulfillment throughput.",
              example: `${fulfilledCount} fulfilled orders.`,
            }}
          />
          <KPICard
            title="Pending Orders"
            value={String(pendingCount)}
            explanation={{
              title: "Pending Orders",
              what: "Orders awaiting processing or dispatch.",
              calculation: "Count of Pending, Processing, and Ready for Dispatch orders.",
              why: "Highlights active fulfillment queue.",
              example: `${pendingCount} orders in queue.`,
            }}
          />
          <KPICard
            title="Overdue Orders"
            value={String(overdueCount)}
            highlightTone={overdueCount > 0 ? "critical" : "default"}
            explanation={{
              title: "Overdue Orders",
              what: "Orders past their expected delivery date.",
              calculation: "Count of orders with status Overdue.",
              why: "Requires immediate logistics prioritization.",
              example: `${overdueCount} overdue orders.`,
            }}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartCard
            title="Revenue by Product"
            subtitle="PKR booked per ethanol grade"
            explanation={{
              title: "Revenue by Product",
              what: "Total order revenue grouped by product category.",
              calculation: "Sum of Total Revenue (PKR) per product.",
              why: "Shows which grades drive the most revenue.",
              example: "Industrial Ethanol 99.9% commands the highest unit price.",
            }}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={revenueByProduct}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="product" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                <YAxis
                  tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  width={48}
                />
                <Tooltip formatter={(v: number) => formatPkr(v)} />
                <Bar dataKey="revenue" fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Sales Performance by Customer"
            subtitle="Top accounts by order revenue (PKR)"
            explanation={{
              title: "Sales by Customer",
              what: "Revenue contribution from each B2B customer.",
              calculation: "Sum of Total Revenue (PKR) grouped by customer.",
              why: "Identifies key accounts and concentration risk.",
              example: "Compare Meridian Chemicals, Apex Industrial Supply, and others.",
            }}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={revenueByCustomer}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="customer" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                <YAxis
                  tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  width={48}
                />
                <Tooltip formatter={(v: number) => formatPkr(v)} />
                <Bar dataKey="revenue" fill="#172B4D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Orders Table */}
        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(o) => o.id}
          searchPlaceholder="Search by Order ID, customer, or product..."
          searchFilter={(o, q) =>
            o.id.toLowerCase().includes(q) ||
            o.customer.toLowerCase().includes(q) ||
            o.product.toLowerCase().includes(q)
          }
          onRowClick={setSelectedOrder}
          onResetFilters={() => {
            setCustomerFilter("all");
            setProductFilter("all");
            setStatusFilter("all");
            resetGlobalFilters();
          }}
          toolbarExtra={
            <>
              <Select value={customerFilter} onValueChange={setCustomerFilter}>
                <SelectTrigger className="h-8 w-44 text-xs">
                  <SelectValue placeholder="All Customers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customers</SelectItem>
                  {CUSTOMERS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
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
                <SelectTrigger className="h-8 w-40 text-xs">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Processing">Processing</SelectItem>
                  <SelectItem value="Ready for Dispatch">Ready for Dispatch</SelectItem>
                  <SelectItem value="Dispatched">Dispatched</SelectItem>
                  <SelectItem value="Delivered">Delivered</SelectItem>
                  <SelectItem value="Overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </>
          }
        />

        <DetailDrawer
          open={!!selectedOrder}
          onOpenChange={(open) => !open && setSelectedOrder(null)}
          title={selectedOrder ? `Order ${selectedOrder.id}` : ""}
          subtitle={selectedOrder ? selectedOrder.customer : undefined}
        >
          {selectedOrder && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Order Status</span>
                <StatusBadge status={selectedOrder.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Order Date</span>
                <span>{formatShortDate(selectedOrder.orderDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Product</span>
                <span className="font-medium">{selectedOrder.product}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Quantity</span>
                <span className="tabular-nums">{formatLitres(selectedOrder.quantityLitres)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Unit Price</span>
                <span className="tabular-nums">{formatPkr(selectedOrder.unitPricePkr)} / L</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="font-semibold text-foreground">Total Revenue</span>
                <span className="font-bold tabular-nums text-foreground">
                  {formatPkr(selectedOrder.totalRevenuePkr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Expected Delivery</span>
                <span>{formatShortDate(selectedOrder.expectedDeliveryDate)}</span>
              </div>
            </div>
          )}
        </DetailDrawer>
      </div>
    </DashboardLayout>
  );
}
