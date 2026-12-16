import React, { useState } from "react";
import { Calendar, RotateCcw } from "lucide-react";
import { useDashboard } from "../../context/DashboardContext";
import { formatShortDate } from "../../lib/formatters";
import type { DatePreset } from "../../types/dashboard";
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

const PRESETS: { value: DatePreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
];

export function GlobalDateFilter() {
  const { dateRange, setDatePreset, setCustomDateRange, resetGlobalFilters } = useDashboard();
  const [open, setOpen] = useState(false);
  const [fromInput, setFromInput] = useState(dateRange.from);
  const [toInput, setToInput] = useState(dateRange.to);
  const [error, setError] = useState<string | null>(null);

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromInput || !toInput) {
      setError("Please select both start and end dates.");
      return;
    }
    if (fromInput > toInput) {
      setError("Start date cannot be after end date.");
      return;
    }
    setError(null);
    setCustomDateRange(fromInput, toInput);
    setOpen(false);
  };

  const activeLabel =
    dateRange.preset === "custom"
      ? `${formatShortDate(dateRange.from)} – ${formatShortDate(dateRange.to)}`
      : PRESETS.find((p) => p.value === dateRange.preset)?.label ?? "Last 30 Days";

  return (
    <div className="flex items-center gap-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-2 text-xs font-medium border-border bg-card hover:bg-accent"
            aria-label="Select reporting period"
          >
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="hidden sm:inline">{activeLabel}</span>
            <span className="sm:hidden">
              {dateRange.preset === "custom" ? "Custom" : activeLabel}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-3" align="end">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">Reporting Period</span>
              {dateRange.preset !== "30d" && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-muted-foreground"
                  onClick={() => {
                    resetGlobalFilters();
                    setOpen(false);
                  }}
                >
                  <RotateCcw className="mr-1 h-3 w-3" />
                  Reset
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESETS.map((preset) => (
                <Button
                  key={preset.value}
                  variant={dateRange.preset === preset.value ? "default" : "outline"}
                  size="sm"
                  className="h-8 text-xs justify-start"
                  onClick={() => {
                    setDatePreset(preset.value);
                    setOpen(false);
                  }}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
            <div className="border-t border-border pt-3">
              <form onSubmit={handleApplyCustom} className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Custom Range</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="date-from" className="text-[11px]">
                      From
                    </Label>
                    <Input
                      id="date-from"
                      type="date"
                      value={fromInput}
                      max={toInput}
                      onChange={(e) => setFromInput(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="date-to" className="text-[11px]">
                      To
                    </Label>
                    <Input
                      id="date-to"
                      type="date"
                      value={toInput}
                      min={fromInput}
                      onChange={(e) => setToInput(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
                {error && <p className="text-[11px] text-destructive">{error}</p>}
                <Button type="submit" size="sm" className="w-full h-8 text-xs">
                  Apply Custom Range
                </Button>
              </form>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
