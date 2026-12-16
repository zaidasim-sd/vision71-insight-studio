import React, { useEffect, useRef, useState } from "react";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { LoadingSkeleton } from "../bi/StateViews";
import { useDashboard } from "../../context/DashboardContext";
import { cn } from "../../lib/utils";

interface DashboardLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function DashboardLayout({ title, children }: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { dateRange } = useDashboard();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 160);
    return () => clearTimeout(timer);
  }, [dateRange.from, dateRange.to, dateRange.preset]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div
        className={cn(
          "flex min-h-screen flex-col transition-all duration-200",
          collapsed ? "lg:pl-16" : "lg:pl-60"
        )}
      >
        <AppHeader title={title} onOpenMobileNav={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-4 sm:px-6 lg:px-8 max-w-[1600px] w-full mx-auto">
          {isLoading ? <LoadingSkeleton rows={6} /> : children}
        </main>
      </div>
    </div>
  );
}
