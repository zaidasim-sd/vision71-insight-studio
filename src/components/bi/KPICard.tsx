import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { MetricExplanation } from "../../types/dashboard";
import { cn } from "../../lib/utils";
import { MetricInfoPopover } from "./MetricInfoPopover";

interface KPICardProps {
  title: string;
  value: string;
  unit?: string;
  comparison?: string;
  trendPercent?: number;
  trendInverse?: boolean; // true when lower is better (e.g. downtime, overdue)
  explanation: MetricExplanation;
  onClick?: () => void;
  highlightTone?: "default" | "warning" | "critical";
}

export function KPICard({
  title,
  value,
  unit,
  comparison,
  trendPercent,
  trendInverse = false,
  explanation,
  onClick,
  highlightTone = "default",
}: KPICardProps) {
  const isPositive = trendPercent !== undefined && trendPercent > 0;
  const isNegative = trendPercent !== undefined && trendPercent < 0;
  const isGood = trendInverse ? isNegative : isPositive;
  const isBad = trendInverse ? isPositive : isNegative;

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        "w-full text-left rounded-xl border bg-card p-4 transition-colors",
        highlightTone === "critical"
          ? "border-red-300 dark:border-red-800"
          : highlightTone === "warning"
            ? "border-amber-300 dark:border-amber-800"
            : "border-border",
        onClick &&
          "hover:border-primary/40 hover:bg-accent/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <MetricInfoPopover explanation={explanation} />
      </div>

      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {value}
        </span>
        {unit && <span className="text-xs font-medium text-muted-foreground">{unit}</span>}
      </div>

      {(trendPercent !== undefined || comparison) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
          {trendPercent !== undefined && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-semibold tabular-nums",
                isGood
                  ? "text-emerald-700 dark:text-emerald-400"
                  : isBad
                    ? "text-red-700 dark:text-red-400"
                    : "text-muted-foreground"
              )}
            >
              {isPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              ) : isNegative ? (
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {Math.abs(trendPercent).toFixed(1)}%
            </span>
          )}
          {comparison && <span className="text-muted-foreground">{comparison}</span>}
        </div>
      )}
    </div>
  );
}
