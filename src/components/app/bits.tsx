import { CloudRain, Cloud, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_META, type ResultStatus } from "@/lib/compliance";
import { PERIOD_LABEL, type PeriodKey } from "@/lib/period";
import { cn } from "@/lib/utils";

const STATUS_CLASS: Record<ResultStatus, string> = {
  conforme: "bg-ok-soft text-ok-foreground border-ok/40",
  alerta: "bg-warn-soft text-warn-foreground border-warn/60",
  nao_conforme: "bg-bad-soft text-bad-foreground border-bad/50",
  sem_limite: "bg-pa-soft text-muted-foreground border-border",
};
const DOT: Record<ResultStatus, string> = {
  conforme: "bg-ok",
  alerta: "bg-warn",
  nao_conforme: "bg-bad",
  sem_limite: "bg-pa",
};

export function StatusBadge({ status, short = false }: { status: ResultStatus; short?: boolean }) {
  return (
    <Badge variant="outline" className={cn("gap-1.5 whitespace-nowrap font-semibold", STATUS_CLASS[status])}>
      <span className={cn("size-2 rounded-full", DOT[status])} />
      {short ? STATUS_META[status].short : STATUS_META[status].label}
    </Badge>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "ok" | "warn" | "bad";
}) {
  const toneCls = {
    default: "text-primary bg-accent",
    ok: "text-ok-foreground bg-ok-soft",
    warn: "text-warn-foreground bg-warn-soft",
    bad: "text-bad-foreground bg-bad-soft",
  }[tone];
  return (
    <div className="surface avoid-break flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        {icon && <span className={cn("flex size-9 items-center justify-center rounded-lg [&_svg]:size-[18px]", toneCls)}>{icon}</span>}
      </div>
      <div className="font-display text-3xl font-bold tracking-tight text-foreground">{value}</div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function WeatherIcon({ w, className }: { w: string | null | undefined; className?: string }) {
  if (w === "chuva") return <CloudRain className={className} aria-label="Chuva" />;
  if (w === "nublado") return <Cloud className={className} aria-label="Nublado" />;
  if (w === "sol") return <Sun className={className} aria-label="Sol" />;
  return null;
}

export function PeriodFilter({
  value,
  onChange,
  from,
  to,
  onFrom,
  onTo,
}: {
  value: PeriodKey;
  onChange: (v: PeriodKey) => void;
  from: string;
  to: string;
  onFrom: (v: string) => void;
  onTo: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg border bg-card p-1">
        {(Object.keys(PERIOD_LABEL) as PeriodKey[]).map((k) => (
          <button
            key={k}
            onClick={() => onChange(k)}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
              value === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {PERIOD_LABEL[k]}
          </button>
        ))}
      </div>
      {value === "custom" && (
        <div className="flex items-center gap-2">
          <Input type="date" value={from} onChange={(e) => onFrom(e.target.value)} className="h-9 w-[150px] bg-card" aria-label="Data inicial" />
          <span className="text-sm text-muted-foreground">a</span>
          <Input type="date" value={to} onChange={(e) => onTo(e.target.value)} className="h-9 w-[150px] bg-card" aria-label="Data final" />
        </div>
      )}
    </div>
  );
}

export function SimpleSelect({
  value,
  onChange,
  options,
  placeholder,
  className,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
  label?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-9 bg-card", className)} aria-label={label ?? placeholder}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="surface flex flex-col items-center justify-center gap-1 p-10 text-center">
      <div className="font-display text-lg font-semibold">{title}</div>
      {text && <p className="max-w-md text-sm text-muted-foreground">{text}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="surface h-28 animate-pulse bg-muted" />
      ))}
    </div>
  );
}
