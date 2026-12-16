import { Bell, Menu, Moon, Sun } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useDashboard } from "../../context/DashboardContext";
import { GlobalDateFilter } from "./GlobalDateFilter";
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Badge } from "../ui/badge";

interface AppHeaderProps {
  title: string;
  onOpenMobileNav: () => void;
}

export function AppHeader({ title, onOpenMobileNav }: AppHeaderProps) {
  const { theme, toggleTheme, alerts } = useDashboard();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMobileNav}
          className="lg:hidden h-9 w-9 shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="font-heading text-base font-bold text-foreground truncate sm:text-lg">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden xl:inline-block text-xs text-muted-foreground mr-1">
          Last updated: Dec 16, 2026 · 11:30 AM
        </span>

        <GlobalDateFilter />

        {/* Notifications popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="relative h-8 w-8 border-border bg-card"
              aria-label={`Operational notifications (${alerts.length} active)`}
            >
              <Bell className="h-4 w-4 text-muted-foreground" />
              {alerts.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                  {alerts.length}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-3" align="end">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="text-xs font-semibold">Active Operational Alerts</span>
              <Badge variant="secondary" className="text-[10px]">
                {alerts.length} active
              </Badge>
            </div>
            <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
              {alerts.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No active alerts.
                </p>
              ) : (
                alerts.map((alert) => (
                  <Link
                    key={alert.id}
                    to={alert.targetRoute}
                    className="block rounded-md border border-border p-2 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {alert.title}
                      </span>
                      <span
                        className={
                          alert.severity === "Critical"
                            ? "text-[10px] font-semibold text-destructive"
                            : alert.severity === "Warning"
                              ? "text-[10px] font-semibold text-amber-600 dark:text-amber-400"
                              : "text-[10px] font-semibold text-blue-600 dark:text-blue-400"
                        }
                      >
                        {alert.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                      {alert.description}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Theme toggle */}
        <Button
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          className="h-8 w-8 border-border bg-card"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-muted-foreground" />
          )}
        </Button>
      </div>
    </header>
  );
}
