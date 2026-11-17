import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, CalendarCheck, ChevronRight, FlaskConical } from "lucide-react";
import { PageHeader } from "@/components/app/AppShell";
import { EmptyState, KpiCard } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { lastResultsQuery, parametersQuery, planQuery, pointsQuery } from "@/lib/data";
import { agendaItem, FREQUENCY_LABEL, localDay, type AgendaItem, type AgendaState, type Frequency } from "@/lib/schedule";
import { fmtDay } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda de coletas – Análises ETE" },
      { name: "description", content: "Coletas e análises pendentes para hoje e atrasadas, por ponto de amostragem." },
      { property: "og:title", content: "Agenda de coletas – Análises ETE" },
      { property: "og:description", content: "Coletas e análises pendentes para hoje e atrasadas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context: { queryClient: qc } }) =>
    Promise.all([qc.ensureQueryData(pointsQuery), qc.ensureQueryData(parametersQuery), qc.ensureQueryData(planQuery), qc.ensureQueryData(lastResultsQuery)]),
  component: Agenda,
});

const FILTERS: { key: AgendaState | "pendentes"; label: string }[] = [
  { key: "pendentes", label: "Hoje + atrasados" },
  { key: "atrasado", label: "Atrasados" },
  { key: "hoje", label: "Hoje" },
  { key: "proximo", label: "Próximos 3 dias" },
];

function Agenda() {
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { data: params } = useSuspenseQuery(parametersQuery);
  const { data: plan } = useSuspenseQuery(planQuery);
  const { data: last } = useSuspenseQuery(lastResultsQuery);
  const [filter, setFilter] = useState<AgendaState | "pendentes">("pendentes");
  const today = localDay(new Date());

  const items = useMemo(() => {
    const lastMap = new Map(last.map((l) => [`${l.point_id}|${l.parameter_id}`, l.last_at]));
    return plan.map((p) =>
      agendaItem({ pointId: p.point_id, parameterId: p.parameter_id, frequency: p.frequency as Frequency }, lastMap.get(`${p.point_id}|${p.parameter_id}`) ?? null, today),
    );
  }, [plan, last, today]);

  const counts = {
    atrasado: items.filter((i) => i.state === "atrasado").length,
    hoje: items.filter((i) => i.state === "hoje").length,
    proximo: items.filter((i) => i.state === "proximo").length,
  };
  const visible = items.filter((i) => (filter === "pendentes" ? i.state === "atrasado" || i.state === "hoje" : i.state === filter));
  const paramMap = new Map(params.map((p) => [p.id, p]));

  const byPoint = points
    .filter((p) => p.active)
    .map((pt) => ({ pt, items: visible.filter((i) => i.pointId === pt.id).sort((a, b) => b.daysLate - a.daysLate) }))
    .filter((g) => g.items.length);

  return (
    <>
      <PageHeader
        title="Agenda de coletas"
        subtitle={`Hoje, ${new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", timeZone: "America/Sao_Paulo" })}`}
        actions={
          <Button asChild size="lg">
            <Link to="/lancamento"><FlaskConical /> Lançar análise</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <KpiCard label="Atrasados" value={counts.atrasado} icon={<AlertTriangle />} tone={counts.atrasado ? "bad" : "ok"} hint="análises vencidas" />
        <KpiCard label="Para hoje" value={counts.hoje} icon={<CalendarCheck />} tone="default" hint="conforme frequência" />
        <KpiCard label="Próximos 3 dias" value={counts.proximo} icon={<CalendarClock />} tone="warn" hint="programar coleta" />
      </div>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              filter === f.key ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {byPoint.length === 0 && (
          <div className="md:col-span-2">
            <EmptyState title="Nada pendente neste filtro" text="Todas as coletas programadas estão em dia." />
          </div>
        )}
        {byPoint.map(({ pt, items }) => (
          <div key={pt.id} className="surface overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b bg-muted/60 px-4 py-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-primary">{pt.code}</div>
                <div className="font-display font-semibold">{pt.name}</div>
              </div>
              <Button asChild size="sm">
                <Link to="/lancamento" search={{ ponto: pt.id }}>
                  Lançar <ChevronRight />
                </Link>
              </Button>
            </div>
            <ul className="divide-y">
              {items.map((i) => (
                <AgendaRow key={i.parameterId} item={i} name={paramMap.get(i.parameterId)?.name ?? "?"} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

function AgendaRow({ item, name }: { item: AgendaItem; name: string }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <div className="truncate font-medium">{name}</div>
        <div className="text-xs text-muted-foreground">
          {FREQUENCY_LABEL[item.frequency]} · última: {item.lastDay ? fmtDay(item.lastDay) : "nunca"}
        </div>
      </div>
      {item.state === "atrasado" ? (
        <Badge variant="outline" className="shrink-0 border-bad/50 bg-bad-soft font-semibold text-bad-foreground">
          {item.daysLate} {item.daysLate === 1 ? "dia" : "dias"} de atraso
        </Badge>
      ) : item.state === "hoje" ? (
        <Badge variant="outline" className="shrink-0 border-primary/40 bg-accent font-semibold text-accent-foreground">Hoje</Badge>
      ) : (
        <Badge variant="outline" className="shrink-0 border-warn/60 bg-warn-soft font-semibold text-warn-foreground">{fmtDay(item.dueDay)}</Badge>
      )}
    </li>
  );
}
