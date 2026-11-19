/** ((Entrada - Saída) / Entrada) * 100 */
export function removalEfficiency(inflow: number | null | undefined, outflow: number | null | undefined) {
  if (inflow == null || outflow == null || inflow <= 0) return null;
  return ((inflow - outflow) / inflow) * 100;
}

export interface EffRow {
  pointId: string;
  parameterId: string;
  value: number;
  collectedAt: string;
}

export interface MonthlyEfficiency {
  month: string; // YYYY-MM
  inflow: number | null;
  outflow: number | null;
  efficiency: number | null;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function monthKey(iso: string) {
  const d = new Date(iso);
  const local = new Date(d.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  return `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}`;
}

/** Monthly averages of entrada and saída, efficiency from those averages. */
export function monthlyEfficiency(
  rows: EffRow[],
  parameterId: string,
  inPointId: string,
  outPointId: string,
): MonthlyEfficiency[] {
  const buckets = new Map<string, { i: number[]; o: number[] }>();
  for (const r of rows) {
    if (r.parameterId !== parameterId) continue;
    if (r.pointId !== inPointId && r.pointId !== outPointId) continue;
    const k = monthKey(r.collectedAt);
    const b = buckets.get(k) ?? { i: [], o: [] };
    (r.pointId === inPointId ? b.i : b.o).push(r.value);
    buckets.set(k, b);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, b]) => {
      const inflow = avg(b.i);
      const outflow = avg(b.o);
      return { month, inflow, outflow, efficiency: removalEfficiency(inflow, outflow) };
    });
}

export function overallEfficiency(rows: EffRow[], parameterId: string, inPointId: string, outPointId: string) {
  const i = rows.filter((r) => r.parameterId === parameterId && r.pointId === inPointId).map((r) => r.value);
  const o = rows.filter((r) => r.parameterId === parameterId && r.pointId === outPointId).map((r) => r.value);
  return { inflow: avg(i), outflow: avg(o), efficiency: removalEfficiency(avg(i), avg(o)) };
}

export type RuleResult = "remocao" | "concentracao" | "nao_atende" | "acompanhamento" | "sem_dados";

/**
 * LAO rule "X mg/L ou Y% de remoção": met when the mean effluent concentration is within
 * the maximum OR the removal efficiency reaches the minimum.
 */
export function dischargeRule(
  efficiency: number | null,
  outflowAvg: number | null,
  maxValue: number | null | undefined,
  removalMinPct: number | null | undefined,
): RuleResult {
  if (removalMinPct == null) return "acompanhamento";
  if (efficiency == null && outflowAvg == null) return "sem_dados";
  if (efficiency != null && efficiency >= removalMinPct) return "remocao";
  if (maxValue != null && outflowAvg != null && outflowAvg <= maxValue) return "concentracao";
  return "nao_atende";
}

export const RULE_LABEL: Record<RuleResult, string> = {
  remocao: "Atende (remoção)",
  concentracao: "Atende (concentração)",
  nao_atende: "Não atende",
  acompanhamento: "Acompanhamento",
  sem_dados: "Sem dados",
};
