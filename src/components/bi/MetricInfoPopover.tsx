import { useState } from "react";
import { Info } from "lucide-react";
import type { MetricExplanation } from "../../types/dashboard";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";

interface MetricInfoPopoverProps {
  explanation: MetricExplanation;
}

export function MetricInfoPopover({ explanation }: MetricInfoPopoverProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
              aria-label={`Explain ${explanation.title}`}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(true);
              }}
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[240px] text-xs">
            <p className="font-semibold">{explanation.title}</p>
            <p className="text-[11px] opacity-90 mt-0.5">{explanation.what}</p>
            <p className="text-[10px] opacity-75 mt-1">Click for full details</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="sm:max-w-md backdrop-blur-md"
          onClick={(e) => e.stopPropagation()}
        >
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-bold">
              {explanation.title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Metric definition, calculation, and operational context
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs pt-1">
            <div>
              <span className="font-semibold text-foreground block mb-0.5">
                What it represents
              </span>
              <span className="text-muted-foreground">{explanation.what}</span>
            </div>
            <div>
              <span className="font-semibold text-foreground block mb-0.5">
                How it&apos;s calculated
              </span>
              <span className="text-muted-foreground">{explanation.calculation}</span>
            </div>
            <div>
              <span className="font-semibold text-foreground block mb-0.5">
                Why management should care
              </span>
              <span className="text-muted-foreground">{explanation.why}</span>
            </div>
            <div className="rounded-lg bg-muted/70 p-3 text-xs border border-border">
              <span className="font-semibold text-foreground block mb-0.5">
                Practical Example
              </span>
              <span className="text-muted-foreground">{explanation.example}</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
