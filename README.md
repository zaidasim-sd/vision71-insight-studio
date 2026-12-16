# Vision71 | Manufacturing Operations Intelligence Dashboard

Reference implementation for **Vision71's Business Intelligence Dashboard Quality Framework**, modeling a fictional ethanol manufacturing and distribution business (**Northstar Industrial Manufacturing**).

> **DEMO ENVIRONMENT | SYNTHETIC DATA** — All companies, people, transactions, quantities, revenue figures (PKR), production figures (Litres), and quality records are 100% synthetic and generated locally.

## Technology Stack

- **React 19** + **TypeScript**
- **Vite** + **TanStack Router / TanStack Start**
- **Tailwind CSS v4** + **shadcn/ui**
- **Recharts** for interactive data visualizations
- **Lucide React** for icons
- **date-fns** for date calculations

## Installation & Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit tests
npm test

# Build for production
npm run build
```

## Implemented Features

1. **Overview (`/`)**: Executive operational summary with dismissible alerts, 6 KPI cards with contextual metric explanations, Actual vs Target production trend, Sales revenue trend, Production by product, Inventory stock health, Recent operational activity, and 3 illustrative Decision Insight scenarios.
2. **Production (`/production`)**: Production KPIs, Actual vs Target trend, Production by line, and a searchable/sortable/filterable table with a row detail drawer.
3. **Sales & Orders (`/sales`)**: Revenue & fulfillment KPIs, Revenue by product and customer charts, and an order management table with detail drawer.
4. **Inventory (`/inventory`)**: Stock health KPIs, Closing stock vs minimum threshold chart, configurable minimum thresholds persisted in `localStorage`, and stock movement history drawer.
5. **Quality (`/quality`)**: Quality pass rate KPIs, Pass rate by product chart, and filterable inspection table with lab detail drawer.
6. **Reports (`/reports`)**: Date-filtered operational summaries and functional CSV exports for Production, Sales, Inventory, and Quality datasets.
7. **Global Filtering & Theme**: Consistent global date range selector (`Today`, `Last 7 Days`, `Last 30 Days`, `Last 90 Days`, `Custom Range`) with previous-period comparisons, plus Light/Dark theme toggle.

## Known Limitations

- Uses deterministic local synthetic data (`src/data/synthetic-data.ts`) rather than a live backend API.
- User-configured inventory thresholds and dismissed alerts are persisted in browser `localStorage`.
