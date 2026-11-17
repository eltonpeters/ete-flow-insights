import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  CalendarCheck,
  Droplets,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Table2,
  Upload,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { ETE_NAME } from "@/lib/data";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/agenda", label: "Agenda", icon: CalendarCheck },
  { to: "/lancamento", label: "Lançar análise", icon: FlaskConical },
  { to: "/dashboard", label: "Painel", icon: LayoutDashboard },
  { to: "/comparar", label: "Entrada × Saída", icon: ArrowLeftRight },
  { to: "/historico", label: "Histórico", icon: Table2 },
  { to: "/relatorio", label: "Relatório mensal", icon: FileText },
  { to: "/importar", label: "Importar planilha", icon: Upload, admin: true },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
  { to: "/usuarios", label: "Usuários", icon: Users, admin: true },
] as const;

const MOBILE = ["/agenda", "/lancamento", "/dashboard"] as const;

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Droplets className="size-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display text-sm font-bold tracking-tight">Análises ETE</div>
          <div className="text-xs opacity-75">SAMAE São Ludgero</div>
        </div>
      )}
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { isAdmin } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="flex flex-col gap-1">
      {NAV.filter((n) => !("admin" in n) || isAdmin).map((n) => {
        const active = path.startsWith(n.to);
        return (
          <Link
            key={n.to}
            to={n.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <n.icon className={cn("size-[18px]", active && "text-sidebar-primary")} />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserBox() {
  const { fullName, user, isAdmin } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="rounded-lg border border-sidebar-border p-3">
      <div className="truncate text-sm font-semibold">{fullName || user?.email}</div>
      <div className="text-xs text-sidebar-foreground/70">{isAdmin ? "Administrador / Engenheiro" : "Operador de campo"}</div>
      <button
        onClick={signOut}
        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-sidebar-primary hover:underline"
      >
        <LogOut className="size-3.5" /> Sair
      </button>
    </div>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isPrint = path.startsWith("/relatorio");
  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-6 bg-sidebar p-4 text-sidebar-foreground lg:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <NavList />
        </div>
        <UserBox />
      </aside>

      {/* Mobile top bar */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between bg-sidebar px-4 text-sidebar-foreground lg:hidden">
        <Brand />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" aria-label="Abrir menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="flex w-72 flex-col gap-6 border-sidebar-border bg-sidebar p-4 text-sidebar-foreground">
            <SheetHeader className="p-0">
              <SheetTitle className="text-sidebar-foreground">
                <Brand />
              </SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto">
              <NavList onNavigate={() => setOpen(false)} />
            </div>
            <UserBox />
          </SheetContent>
        </Sheet>
      </header>

      <main className={cn("lg:pl-64", !isPrint && "pb-24 lg:pb-10")}>
        <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t bg-card lg:hidden">
        {NAV.filter((n) => (MOBILE as readonly string[]).includes(n.to)).map((n) => {
          const active = path.startsWith(n.to);
          return (
            <Link
              key={n.to}
              to={n.to}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 text-xs font-semibold",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <n.icon className="size-5" />
              {n.label}
            </Link>
          );
        })}
      </nav>
      <span className="sr-only">{ETE_NAME}</span>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
