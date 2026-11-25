import { createFileRoute, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Activity, AlertTriangle, FlaskConical, Gauge, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/app/AppShell";
import { KpiCard, PeriodFilter, SimpleSelect, StatusBadge, WeatherIcon } from "@/components/app/bits";
import { TimeSeriesChart } from "@/components/app/charts";
import { usePeriod } from "@/hooks/use-period";
import { complianceRate, limitLabel, type ResultStatus } from "@/lib/compliance";
import { parametersQuery, pointsQuery, resultsQuery } from "@/lib/data";
import { dischargeRule, overallEfficiency, RULE_LABEL, type EffRow } from "@/lib/efficiency";
import { fmtDateTime, fmtNum, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Painel analítico – Análises ETE" },
      { name: "description", content: "Indicadores de conformidade, eficiência de remoção e séries históricas por parâmetro." },
      { property: "og:title", content: "Painel analítico – Análises ETE" },
      { property: "og:description", content: "Conformidade, eficiência e séries históricas da ETE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context: { queryClient: qc } }) => Promise.all([qc.ensureQueryData(pointsQuery), qc.ensureQueryData(parametersQuery)]),
  component: Dashboard,
});

const EFF_PARAMS = ["DBO", "DQO", "SST", "PT"];

function Dashboard() {
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { data: params } = useSuspenseQuery(parametersQuery);
  const p = usePeriod("90d");
  const [pointId, setPointId] = useState("all");
  const [paramId, setParamId] = useState(params.find((x) => x.acronym === "DBO")?.id ?? params[0]?.id);

  const { data: rows = [], isFetching } = useQuery({
    ...resultsQuery({ from: p.range.from, to: p.range.to }),
    placeholderData: keepPreviousData,
  });
  // Latest month with data in the selected period (lab analyses are monthly, so the current month is often still empty).
  const lastMonth = useMemo(() => rows.reduce((m, r) => (r.collected_at && r.collected_at.slice(0, 7) > m ? r.collected_at.slice(0, 7) : m), ""), [rows]);
  const monthRows = useMemo(() => rows.filter((r) => r.collected_at?.slice(0, 7) === lastMonth), [rows, lastMonth]);

  const inPoint = points.find((x) => x.role === "entrada");
  const outPoint = points.find((x) => x.role === "saida");
  const filtered = pointId === "all" ? rows : rows.filter((r) => r.point_id === pointId);
  const statuses = filtered.map((r) => r.status as ResultStatus);
  const rate = complianceRate(statuses);
  const nc = filtered.filter((r) => r.status === "nao_conforme");
  const alerts = filtered.filter((r) => r.status === "alerta");

  const effRows: EffRow[] = useMemo(
    () => rows.map((r) => ({ pointId: r.point_id!, parameterId: r.parameter_id!, value: Number(r.value), collectedAt: r.collected_at! })),
    [rows],
  );
  const dbo = params.find((x) => x.acronym === "DBO");
  const monthEff =
    dbo && inPoint && outPoint
      ? overallEfficiency(
          monthRows.map((r) => ({ pointId: r.point_id!, parameterId: r.parameter_id!, value: Number(r.value), collectedAt: r.collected_at! })),
          dbo.id,
          inPoint.id,
          outPoint.id,
        )
      : null;

  const param = params.find((x) => x.id === paramId);
  const chartPoints = pointId === "all" ? points : points.filter((x) => x.id === pointId);
  const paramsWithData = params.filter((x) => filtered.some((r) => r.parameter_id === x.id));

  return (
    <>
      <PageHeader
        title="Painel analítico"
        subtitle={`ETE do SAMAE de São Ludgero · ${isFetching ? "atualizando…" : `${rows.length.toLocaleString("pt-BR")} resultados no período`}`}
      />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <PeriodFilter value={p.period} onChange={p.setPeriod} from={p.from} to={p.to} onFrom={p.setFrom} onTo={p.setTo} />
        <SimpleSelect
          value={pointId}
          onChange={setPointId}
          label="Ponto de coleta"
          className="w-full lg:w-64"
          options={[{ value: "all", label: "Todos os pontos" }, ...points.map((x) => ({ value: x.id, label: x.name }))]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <KpiCard
          label="Conformidade geral"
          value={fmtPct(rate)}
          icon={<ShieldCheck />}
          tone={rate == null ? "default" : rate >= 95 ? "ok" : rate >= 85 ? "warn" : "bad"}
          hint="resultados avaliados dentro do padrão"
        />
        <KpiCard
          label="Remoção de DBO no mês"
          value={fmtPct(monthEff?.efficiency)}
          icon={<Gauge />}
          tone={monthEff?.efficiency == null ? "default" : monthEff.efficiency >= (dbo?.removal_min_pct ?? 80) ? "ok" : "bad"}
          hint={`mínimo exigido ${dbo?.removal_min_pct ?? 80}% · ${lastMonth ? new Date(`${lastMonth}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }) : "sem dados"}`}
        />
        <KpiCard label="Análises realizadas" value={filtered.length.toLocaleString("pt-BR")} icon={<FlaskConical />} hint="no período e ponto selecionados" />
        <KpiCard
          label="Alertas ativos"
          value={nc.length + alerts.length}
          icon={<AlertTriangle />}
          tone={nc.length ? "bad" : alerts.length ? "warn" : "ok"}
          hint={`${nc.length} não conformes · ${alerts.length} próximos ao limite`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="surface p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Série temporal</h2>
              {param && <p className="text-xs text-muted-foreground">Limite: {limitLabel(param.min_value, param.max_value, param.unit)} · {param.legislation}</p>}
            </div>
            <SimpleSelect
              value={paramId ?? ""}
              onChange={setParamId}
              label="Parâmetro"
              className="w-full sm:w-64"
              options={(paramsWithData.length ? paramsWithData : params).map((x) => ({ value: x.id, label: `${x.name} (${x.unit})` }))}
            />
          </div>
          {param && <TimeSeriesChart rows={filtered} parameter={param} points={chartPoints} />}
        </section>

        <section className="surface p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Eficiência de remoção</h2>
            <Link to="/comparar" className="text-sm font-medium text-primary hover:underline">Detalhar</Link>
          </div>
          <p className="mb-4 text-xs text-muted-foreground">((Entrada − Saída) / Entrada) × 100 · médias do período</p>
          <div className="space-y-3">
            {EFF_PARAMS.map((acr) => {
              const prm = params.find((x) => x.acronym === acr);
              if (!prm || !inPoint || !outPoint) return null;
              const e = overallEfficiency(effRows, prm.id, inPoint.id, outPoint.id);
              const rule = dischargeRule(e.efficiency, e.outflow, prm.max_value, prm.removal_min_pct);
              const ok = rule !== "nao_atende";
              return (
                <div key={acr} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{prm.name}</span>
                    <span className={cn("font-display text-xl font-bold", e.efficiency == null ? "text-muted-foreground" : ok ? "text-ok-foreground" : "text-bad-foreground")}>
                      {fmtPct(e.efficiency)}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", ok ? "bg-ok" : "bg-bad")} style={{ width: `${Math.max(0, Math.min(100, e.efficiency ?? 0))}%` }} />
                  </div>
                  <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                    <span>{fmtNum(e.inflow, 1)} → {fmtNum(e.outflow, 1)} {prm.unit}</span>
                    <span>{prm.removal_min_pct != null ? `${RULE_LABEL[rule]} · ${prm.max_value ?? "—"} ${prm.unit} ou ${prm.removal_min_pct}%` : "acompanhamento"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="surface mt-6 p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <Activity className="size-5 text-primary" />
          <h2 className="font-display text-lg font-semibold">Ocorrências recentes</h2>
        </div>
        {nc.length + alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum resultado fora do padrão no período.</p>
        ) : (
          <ul className="divide-y">
            {[...nc, ...alerts]
              .sort((a, b) => (b.collected_at ?? "").localeCompare(a.collected_at ?? ""))
              .slice(0, 12)
              .map((r) => (
                <li key={r.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="w-36 shrink-0 text-xs text-muted-foreground">{fmtDateTime(r.collected_at!)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">
                      {r.parameter_name} · <span className="text-muted-foreground">{r.point_name}</span>
                    </div>
                    {r.corrective_action && <div className="text-xs text-muted-foreground">Ação: {r.corrective_action}</div>}
                  </div>
                  <div className="flex items-center gap-3">
                    <WeatherIcon w={r.weather} className="size-4 text-muted-foreground" />
                    <span className="font-semibold tabular-nums">{r.qualifier ?? ""}{fmtNum(Number(r.value))} {r.unit}</span>
                    <StatusBadge status={r.status as ResultStatus} short />
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>
    </>
  );
}
