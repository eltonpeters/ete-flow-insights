import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { PageHeader } from "@/components/app/AppShell";
import { SimpleSelect, StatusBadge } from "@/components/app/bits";
import { TimeSeriesChart } from "@/components/app/charts";
import { Button } from "@/components/ui/button";
import { complianceRate, limitLabel, type ResultStatus } from "@/lib/compliance";
import { ETE_NAME, ETE_ORG, parametersQuery, planQuery, pointsQuery, resultsQuery } from "@/lib/data";
import { dischargeRule, overallEfficiency, RULE_LABEL, type EffRow } from "@/lib/efficiency";
import { fmtDateTime, fmtNum, fmtPct, WEATHER_LABEL } from "@/lib/format";
import { localDay } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/relatorio")({
  head: () => ({
    meta: [
      { title: "Relatório mensal – Análises ETE" },
      { name: "description", content: "Relatório mensal de monitoramento da ETE pronto para impressão e prestação de contas." },
      { property: "og:title", content: "Relatório mensal – Análises ETE" },
      { property: "og:description", content: "Relatório mensal de monitoramento da ETE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context: { queryClient: qc } }) => Promise.all([qc.ensureQueryData(pointsQuery), qc.ensureQueryData(parametersQuery), qc.ensureQueryData(planQuery)]),
  component: Relatorio,
});

function monthOptions() {
  const today = localDay(new Date());
  const [y, m] = today.split("-").map(Number) as [number, number];
  return Array.from({ length: 18 }).map((_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 15));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const l = d.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
    return { value: key, label: l.charAt(0).toUpperCase() + l.slice(1) };
  });
}

const EFF = ["DBO", "DQO", "SST", "PT"];

function Relatorio() {
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { data: params } = useSuspenseQuery(parametersQuery);
  const { data: plan } = useSuspenseQuery(planQuery);
  const months = useMemo(monthOptions, []);
  const [month, setMonth] = useState(months[1]!.value);
  const [y, m] = month.split("-").map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const from = `${month}-01T00:00:00-03:00`;
  const to = `${month}-${String(lastDay).padStart(2, "0")}T23:59:59-03:00`;
  const { data: rows = [], isLoading } = useQuery(resultsQuery({ from, to }));
  const label = months.find((x) => x.value === month)?.label ?? month;

  const inPoint = points.find((x) => x.role === "entrada");
  const outPoint = points.find((x) => x.role === "saida");
  const effRows: EffRow[] = rows.map((r) => ({ pointId: r.point_id!, parameterId: r.parameter_id!, value: Number(r.value), collectedAt: r.collected_at! }));
  const rate = complianceRate(rows.map((r) => r.status as ResultStatus));
  const nc = rows.filter((r) => r.status === "nao_conforme");
  const collections = new Set(rows.map((r) => r.collection_id)).size;
  const rainDays = new Set(rows.filter((r) => r.weather === "chuva").map((r) => localDay(r.collected_at!))).size;

  const outStats = outPoint
    ? params
        .map((prm) => {
          const v = rows.filter((r) => r.point_id === outPoint.id && r.parameter_id === prm.id);
          if (!v.length) return null;
          const vals = v.map((r) => Number(r.value));
          const pp = plan.find((x) => x.point_id === outPoint.id && x.parameter_id === prm.id);
          return {
            prm,
            n: vals.length,
            min: Math.min(...vals),
            avg: vals.reduce((a, b) => a + b, 0) / vals.length,
            max: Math.max(...vals),
            limit: limitLabel(pp?.min_value ?? prm.min_value, pp?.max_value ?? prm.max_value),
            nc: v.filter((r) => r.status === "nao_conforme").length,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    : [];

  const dbo = params.find((x) => x.acronym === "DBO");

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Relatório mensal"
          subtitle="Use “Imprimir / Salvar PDF” e escolha “Salvar como PDF” na janela de impressão."
          actions={
            <>
              <SimpleSelect value={month} onChange={setMonth} label="Mês" className="w-52" options={months} />
              <Button onClick={() => window.print()}><Printer /> Imprimir / Salvar PDF</Button>
            </>
          }
        />
      </div>

      <article className="mx-auto max-w-[210mm] bg-card p-6 text-[13px] leading-relaxed text-card-foreground shadow-[var(--shadow-card)] sm:p-10 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b-2 border-primary pb-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-primary">{ETE_ORG}</div>
            <h1 className="mt-1 font-display text-2xl font-bold">Relatório Mensal de Monitoramento</h1>
            <div className="text-sm text-muted-foreground">{ETE_NAME} · Corpo receptor: Rio Braço do Norte</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Competência</div>
            <div className="font-display text-lg font-bold">{label}</div>
          </div>
        </header>

        {isLoading ? (
          <p className="py-10 text-center text-muted-foreground">Carregando dados…</p>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">Não há análises registradas neste mês.</p>
        ) : (
          <>
            <section className="avoid-break mt-6 grid grid-cols-4 gap-3">
              {[
                ["Análises", rows.length.toLocaleString("pt-BR")],
                ["Coletas", collections],
                ["Conformidade", fmtPct(rate)],
                ["Não conformidades", nc.length],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded-lg border p-3">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
                  <div className="font-display text-xl font-bold">{v}</div>
                </div>
              ))}
            </section>
            <p className="mt-2 text-xs text-muted-foreground">Dias de coleta com chuva no mês: {rainDays}.</p>

            <section className="avoid-break mt-6">
              <h2 className="mb-2 font-display text-base font-bold">1. Eficiência de remoção ({inPoint?.code} → {outPoint?.code})</h2>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-muted text-left text-[11px] uppercase tracking-wide">
                    <th className="border px-2 py-1.5">Parâmetro</th>
                    <th className="border px-2 py-1.5 text-right">Entrada (média)</th>
                    <th className="border px-2 py-1.5 text-right">Saída (média)</th>
                    <th className="border px-2 py-1.5 text-right">Eficiência</th>
                    <th className="border px-2 py-1.5 text-right">Exigido</th>
                    <th className="border px-2 py-1.5">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {EFF.map((acr) => {
                    const prm = params.find((x) => x.acronym === acr);
                    if (!prm || !inPoint || !outPoint) return null;
                    const e = overallEfficiency(effRows, prm.id, inPoint.id, outPoint.id);
                    const rule = dischargeRule(e.efficiency, e.outflow, prm.max_value, prm.removal_min_pct);
                    return (
                      <tr key={acr}>
                        <td className="border px-2 py-1.5">{prm.name} ({prm.unit})</td>
                        <td className="border px-2 py-1.5 text-right tabular-nums">{fmtNum(e.inflow, 1)}</td>
                        <td className="border px-2 py-1.5 text-right tabular-nums">{fmtNum(e.outflow, 1)}</td>
                        <td className="border px-2 py-1.5 text-right font-semibold tabular-nums">{fmtPct(e.efficiency)}</td>
                        <td className="border px-2 py-1.5 text-right">{prm.removal_min_pct != null ? `${prm.max_value ?? "—"} ${prm.unit} ou ≥ ${prm.removal_min_pct}%` : "—"}</td>
                        <td className={cn("border px-2 py-1.5 font-semibold", (rule === "remocao" || rule === "concentracao") && "text-ok-foreground", rule === "nao_atende" && "text-bad-foreground")}>
                          {e.efficiency == null && e.outflow == null ? "Sem dados" : RULE_LABEL[rule]}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {dbo && inPoint && outPoint && (
                <div className="avoid-break mt-4">
                  <div className="mb-1 text-xs font-semibold text-muted-foreground">DBO 5,20 – entrada × saída no mês</div>
                  <TimeSeriesChart rows={rows} parameter={dbo} points={[inPoint, outPoint]} height={220} />
                </div>
              )}
            </section>

            <section className="avoid-break mt-6">
              <h2 className="mb-2 font-display text-base font-bold">2. Efluente tratado – {outPoint?.name}</h2>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-muted text-left text-[11px] uppercase tracking-wide">
                    <th className="border px-2 py-1.5">Parâmetro</th>
                    <th className="border px-2 py-1.5">Un.</th>
                    <th className="border px-2 py-1.5 text-right">Nº</th>
                    <th className="border px-2 py-1.5 text-right">Mín.</th>
                    <th className="border px-2 py-1.5 text-right">Média</th>
                    <th className="border px-2 py-1.5 text-right">Máx.</th>
                    <th className="border px-2 py-1.5">Limite</th>
                    <th className="border px-2 py-1.5 text-right">NC</th>
                  </tr>
                </thead>
                <tbody>
                  {outStats.map((s) => (
                    <tr key={s.prm.id}>
                      <td className="border px-2 py-1.5">{s.prm.name}</td>
                      <td className="border px-2 py-1.5">{s.prm.unit}</td>
                      <td className="border px-2 py-1.5 text-right">{s.n}</td>
                      <td className="border px-2 py-1.5 text-right tabular-nums">{fmtNum(s.min, s.prm.decimals)}</td>
                      <td className="border px-2 py-1.5 text-right font-semibold tabular-nums">{fmtNum(s.avg, s.prm.decimals)}</td>
                      <td className="border px-2 py-1.5 text-right tabular-nums">{fmtNum(s.max, s.prm.decimals)}</td>
                      <td className="border px-2 py-1.5">{s.limit}</td>
                      <td className={cn("border px-2 py-1.5 text-right font-semibold", s.nc > 0 && "text-bad-foreground")}>{s.nc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="mt-6">
              <h2 className="mb-2 font-display text-base font-bold">3. Não conformidades e ações corretivas</h2>
              {nc.length === 0 ? (
                <p className="text-muted-foreground">Nenhuma não conformidade registrada no mês.</p>
              ) : (
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-muted text-left text-[11px] uppercase tracking-wide">
                      <th className="border px-2 py-1.5">Data</th>
                      <th className="border px-2 py-1.5">Ponto</th>
                      <th className="border px-2 py-1.5">Parâmetro</th>
                      <th className="border px-2 py-1.5 text-right">Resultado</th>
                      <th className="border px-2 py-1.5">Clima</th>
                      <th className="border px-2 py-1.5">Ação corretiva</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nc.map((r) => (
                      <tr key={r.id} className="avoid-break">
                        <td className="whitespace-nowrap border px-2 py-1.5">{fmtDateTime(r.collected_at!)}</td>
                        <td className="border px-2 py-1.5">{r.point_code}</td>
                        <td className="border px-2 py-1.5">{r.parameter_name}</td>
                        <td className="whitespace-nowrap border px-2 py-1.5 text-right font-semibold">{fmtNum(Number(r.value))} {r.unit}</td>
                        <td className="border px-2 py-1.5">{r.weather ? WEATHER_LABEL[r.weather] : "—"}</td>
                        <td className="border px-2 py-1.5">{r.corrective_action ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="avoid-break mt-6">
              <h2 className="mb-2 font-display text-base font-bold">4. Situação por ponto</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {points.map((pt) => {
                  const pr = rows.filter((r) => r.point_id === pt.id);
                  if (!pr.length) return null;
                  const pRate = complianceRate(pr.map((r) => r.status as ResultStatus));
                  return (
                    <div key={pt.id} className="rounded-lg border p-2.5">
                      <div className="font-semibold">{pt.name}</div>
                      <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                        <span>{pr.length} análises</span>
                        {pRate == null ? <StatusBadge status="sem_limite" short /> : <span className="font-semibold text-foreground">{fmtPct(pRate)} conforme</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <footer className="avoid-break mt-12 grid grid-cols-2 gap-10 text-center text-xs">
              <div>
                <div className="border-t pt-2">Responsável técnico – Engenheiro(a)</div>
                <div className="text-muted-foreground">CREA nº ______________</div>
              </div>
              <div>
                <div className="border-t pt-2">Diretor(a) – SAMAE São Ludgero</div>
                <div className="text-muted-foreground">Emitido em {new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</div>
              </div>
            </footer>
          </>
        )}
      </article>
    </>
  );
}
