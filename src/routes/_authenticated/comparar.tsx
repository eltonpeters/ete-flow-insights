import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/app/AppShell";
import { PeriodFilter } from "@/components/app/bits";
import { InOutEfficiencyChart, StageProfileChart } from "@/components/app/charts";
import { usePeriod } from "@/hooks/use-period";
import { parametersQuery, pointsQuery, resultsQuery } from "@/lib/data";
import { dischargeRule, monthlyEfficiency, overallEfficiency, RULE_LABEL, type EffRow } from "@/lib/efficiency";
import { fmtMonth, fmtNum, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/comparar")({
  head: () => ({
    meta: [
      { title: "Entrada × Saída – Análises ETE" },
      { name: "description", content: "Comparativo entre esgoto bruto e efluente tratado com curva mensal de eficiência de remoção." },
      { property: "og:title", content: "Entrada × Saída – Análises ETE" },
      { property: "og:description", content: "Comparativo entrada × saída e eficiência de remoção." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context: { queryClient: qc } }) => Promise.all([qc.ensureQueryData(pointsQuery), qc.ensureQueryData(parametersQuery)]),
  component: Comparar,
});

const CANDIDATES = ["DBO", "DQO", "SST", "PT", "NAMON", "NT", "OG", "SSED", "ECOLI"];

function Comparar() {
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { data: params } = useSuspenseQuery(parametersQuery);
  const p = usePeriod("365d");
  const { data: rows = [] } = useQuery({ ...resultsQuery({ from: p.range.from, to: p.range.to }), placeholderData: keepPreviousData });
  const inPoint = points.find((x) => x.role === "entrada");
  const outPoint = points.find((x) => x.role === "saida");
  const effRows: EffRow[] = useMemo(
    () => rows.map((r) => ({ pointId: r.point_id!, parameterId: r.parameter_id!, value: Number(r.value), collectedAt: r.collected_at! })),
    [rows],
  );
  const available = params.filter((x) => CANDIDATES.includes(x.acronym));
  const [acr, setAcr] = useState("DBO");
  const param = available.find((x) => x.acronym === acr) ?? available[0];

  if (!inPoint || !outPoint || !param) {
    return <PageHeader title="Entrada × Saída" subtitle="Cadastre um ponto de Entrada e um de Saída em Configurações." />;
  }
  const monthly = monthlyEfficiency(effRows, param.id, inPoint.id, outPoint.id);
  const overall = overallEfficiency(effRows, param.id, inPoint.id, outPoint.id);
  const stages = points
    .filter((pt) => pt.role !== "receptor")
    .map((pt) => {
      const v = rows.filter((r) => r.point_id === pt.id && r.parameter_id === param.id).map((r) => Number(r.value));
      return { name: pt.code, value: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null };
    })
    .filter((s) => s.value != null);
  const rule = dischargeRule(overall.efficiency, overall.outflow, param.max_value, param.removal_min_pct);
  const meets = rule !== "nao_atende";

  return (
    <>
      <PageHeader title="Entrada × Saída" subtitle={`${inPoint.name} comparado a ${outPoint.name}`} />
      <div className="mb-4">
        <PeriodFilter value={p.period} onChange={p.setPeriod} from={p.from} to={p.to} onFrom={p.setFrom} onTo={p.setTo} />
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {available.map((x) => (
          <button
            key={x.id}
            onClick={() => setAcr(x.acronym)}
            className={cn(
              "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold",
              x.acronym === param.acronym ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {x.name}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="surface p-4">
          <div className="text-sm text-muted-foreground">Média entrada</div>
          <div className="font-display text-2xl font-bold">{fmtNum(overall.inflow, 1)} <span className="text-sm font-medium text-muted-foreground">{param.unit}</span></div>
        </div>
        <div className="surface p-4">
          <div className="text-sm text-muted-foreground">Média saída</div>
          <div className="font-display text-2xl font-bold">{fmtNum(overall.outflow, 1)} <span className="text-sm font-medium text-muted-foreground">{param.unit}</span></div>
        </div>
        <div className={cn("surface p-4", overall.efficiency != null && (meets ? "border-ok" : "border-bad"))}>
          <div className="text-sm text-muted-foreground">Eficiência global</div>
          <div className={cn("font-display text-2xl font-bold", overall.efficiency != null && (meets ? "text-ok-foreground" : "text-bad-foreground"))}>{fmtPct(overall.efficiency)}</div>
          <div className="text-xs text-muted-foreground">
            {param.removal_min_pct != null ? `${RULE_LABEL[rule]} · LAO: ${param.max_value ?? "—"} ${param.unit} ou ${param.removal_min_pct}%` : "Sem exigência de remoção"}
          </div>
        </div>
      </div>

      <section className="surface mt-5 p-4 sm:p-5">
        <h2 className="mb-3 font-display text-lg font-semibold">Médias mensais e curva de eficiência</h2>
        <InOutEfficiencyChart data={monthly} parameter={param} />
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="surface p-4 sm:p-5">
          <h2 className="mb-1 font-display text-lg font-semibold">Perfil ao longo do tratamento</h2>
          <p className="mb-3 text-xs text-muted-foreground">Média do período em cada etapa</p>
          <StageProfileChart data={stages} parameter={param} />
        </section>
        <section className="surface overflow-x-auto p-4 sm:p-5">
          <h2 className="mb-3 font-display text-lg font-semibold">Tabela mensal</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2">Mês</th>
                <th className="py-2 text-right">Entrada</th>
                <th className="py-2 text-right">Saída</th>
                <th className="py-2 text-right">Eficiência</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((m) => (
                <tr key={m.month} className="border-b last:border-0">
                  <td className="py-2 capitalize">{fmtMonth(m.month)}</td>
                  <td className="py-2 text-right tabular-nums">{fmtNum(m.inflow, 1)}</td>
                  <td className="py-2 text-right tabular-nums">{fmtNum(m.outflow, 1)}</td>
                  <td
                    className={cn(
                      "py-2 text-right font-semibold tabular-nums",
                      m.efficiency != null && param.removal_min_pct != null && (m.efficiency >= param.removal_min_pct ? "text-ok-foreground" : "text-bad-foreground"),
                    )}
                  >
                    {fmtPct(m.efficiency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
