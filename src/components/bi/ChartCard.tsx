import React from "react";
import type { MetricExplanation } from "../../types/dashboard";
import { MetricInfoPopover } from "./MetricInfoPopover";
import { cn } from "../../lib/utils";

interface ChartCardProps {
  title: string;
  subtitle?: string;
  explanation: MetricExplanation;
  axisNote?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  explanation,
  axisNote,
  action,
  children,
  className,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-card p-4 sm:p-5 flex flex-col",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="font-heading text-sm sm:text-base font-semibold text-foreground truncate">
              {title}
            </h3>
            <MetricInfoPopover explanation={explanation} />
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="flex-1 min-h-[240px] w-full">{children}</div>

      {axisNote && (
        <p className="mt-2 text-[11px] text-muted-foreground border-t border-border/60 pt-2">
          {axisNote}
        </p>
      )}
    </section>
  );
}
