import { format, parseISO } from "date-fns";

export function formatLitres(value: number, compact = false): string {
  if (compact && Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M L`;
  }
  if (compact && Math.abs(value) >= 10_000) {
    return `${(value / 1_000).toFixed(1)}k L`;
  }
  return `${Math.round(value).toLocaleString("en-PK")} L`;
}

export function formatPkr(value: number, compact = false): string {
  if (compact && Math.abs(value) >= 1_000_000) {
    return `PKR ${(value / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(value) >= 100_000) {
    return `PKR ${(value / 1_000).toFixed(0)}k`;
  }
  return `PKR ${Math.round(value).toLocaleString("en-PK")}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function formatShortDate(isoDate: string): string {
  try {
    return format(parseISO(isoDate), "MMM d, yyyy");
  } catch {
    return isoDate;
  }
}

export function formatAxisDate(isoDate: string): string {
  try {
    return format(parseISO(isoDate), "MMM d");
  } catch {
    return isoDate;
  }
}

export function exportToCsv(filename: string, rows: Record<string, string | number | undefined>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: string | number | undefined) => {
    const str = val === undefined || val === null ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
