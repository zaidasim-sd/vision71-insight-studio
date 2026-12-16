import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Factory,
  ShoppingCart,
  Boxes,
  ShieldCheck,
  FileBarChart2,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Compass,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";

export const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/production", label: "Production", icon: Factory },
  { to: "/sales", label: "Sales & Orders", icon: ShoppingCart },
  { to: "/inventory", label: "Inventory", icon: Boxes },
  { to: "/quality", label: "Quality", icon: ShieldCheck },
  { to: "/reports", label: "Reports", icon: FileBarChart2 },
] as const;

interface AppSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AppSidebar({
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}: AppSidebarProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const renderSidebar = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      {/* Brand header */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-sidebar-border px-3",
          isCollapsed ? "justify-center" : "justify-between"
        )}
      >
        <Link
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md min-w-0"
          title="Northstar Industrial Manufacturing"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-foreground truncate">
                Northstar
              </p>
              <p className="text-[10px] font-medium text-muted-foreground truncate">
                Operations BI
              </p>
            </div>
          )}
        </Link>

        {!isCollapsed && onToggleCollapse && !mobileOpen && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex h-7 w-7 text-muted-foreground hover:text-foreground"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        )}

        {mobileOpen && onCloseMobile && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onCloseMobile}
            className="lg:hidden h-8 w-8"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {isCollapsed && onToggleCollapse && !mobileOpen && (
        <div className="hidden lg:flex justify-center py-2 border-b border-sidebar-border">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Demo indicator */}
      {!isCollapsed && (
        <div className="px-3 py-2.5 border-b border-sidebar-border">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-2 py-0.5 text-[10px] font-semibold tracking-wide text-secondary-foreground w-full justify-center">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary-foreground shrink-0" />
            <span className="truncate">DEMO | SYNTHETIC DATA</span>
          </div>
        </div>
      )}

      {/* Primary Navigation */}
      <nav aria-label="Primary Navigation" className="flex-1 space-y-1 px-2.5 py-3 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              title={isCollapsed ? item.label : undefined}
              className={cn(
                "flex items-center rounded-lg py-2.5 text-xs font-medium transition-colors",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCollapsed ? "justify-center px-2" : "gap-3 px-3",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                  : "text-foreground/75 hover:bg-muted hover:text-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-sidebar-primary" : "text-muted-foreground"
                )}
              />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="border-t border-sidebar-border p-3">
        <div className={cn("flex items-center", isCollapsed ? "justify-center" : "gap-2.5")}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            ZA
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">Zaid Bin Asim</p>
              <p className="truncate text-[11px] text-muted-foreground">Operations Director</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-all duration-200",
          collapsed ? "lg:w-16" : "lg:w-60"
        )}
      >
        {renderSidebar(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 z-50 w-64 max-w-[80vw]">
            {renderSidebar(false)}
          </div>
        </div>
      )}
    </>
  );
}
