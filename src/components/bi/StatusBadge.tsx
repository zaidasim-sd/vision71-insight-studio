import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Wrench,
} from "lucide-react";
import { cn } from "../../lib/utils";

type StatusVariant = "success" | "warning" | "critical" | "info" | "neutral";

const STATUS_MAP: Record<string, StatusVariant> = {
  Exceeding: "success",
  "On Target": "success",
  Completed: "success",
  Delivered: "success",
  Healthy: "success",
  Passed: "success",
  "Below Target": "warning",
  Pending: "warning",
  Processing: "info",
  "Ready for Dispatch": "info",
  Dispatched: "info",
  Low: "warning",
  Warning: "warning",
  "Pending Review": "warning",
  Info: "info",
  Information: "info",
  Maintenance: "neutral",
  Overdue: "critical",
  Critical: "critical",
  Failed: "critical",
};

const VARIANT_CLASSES: Record<StatusVariant, string> = {
  success:
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  warning:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  critical:
    "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800",
  info: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
  neutral:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

function getIcon(variant: StatusVariant, status: string) {
  if (status === "Maintenance") return Wrench;
  if (status === "Pending" || status === "Pending Review") return Clock;
  if (variant === "success") return CheckCircle2;
  if (variant === "warning") return AlertTriangle;
  if (variant === "critical") return AlertCircle;
  return Info;
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const variant = STATUS_MAP[status] ?? "neutral";
  const Icon = getIcon(variant, status);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
