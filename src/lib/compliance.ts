export type ResultStatus = "conforme" | "alerta" | "nao_conforme" | "sem_limite";

/**
 * Mirrors public.evaluate_result_status in the database.
 * - Range (min & max): alert when within (100 - alertPct)% of the range width from either edge.
 * - Max only: alert from alertPct% of the maximum (default 85%).
 * - Min only: alert when up to (100 - alertPct)% above the minimum.
 */
export function evaluateStatus(
  value: number | null | undefined,
  min: number | null | undefined,
  max: number | null | undefined,
  alertPct: number | null | undefined = 85,
): ResultStatus | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const hasMin = min !== null && min !== undefined;
  const hasMax = max !== null && max !== undefined;
  if (!hasMin && !hasMax) return "sem_limite";
  if (hasMax && value > (max as number)) return "nao_conforme";
  if (hasMin && value < (min as number)) return "nao_conforme";
  const margin = (100 - (alertPct ?? 85)) / 100;
  if (hasMin && hasMax) {
    const band = ((max as number) - (min as number)) * margin;
    if (value > (max as number) - band || value < (min as number) + band) return "alerta";
  } else if (hasMax) {
    if (value >= (max as number) * (1 - margin)) return "alerta";
  } else if (value <= (min as number) * (1 + margin)) {
    return "alerta";
  }
  return "conforme";
}

export const STATUS_META: Record<ResultStatus, { label: string; short: string }> = {
  conforme: { label: "Conforme", short: "OK" },
  alerta: { label: "Alerta (próximo ao limite)", short: "Alerta" },
  nao_conforme: { label: "Não conforme", short: "NC" },
  sem_limite: { label: "Acompanhamento", short: "PA" },
};

export function limitLabel(min?: number | null, max?: number | null, unit?: string) {
  const u = unit && unit !== "-" ? ` ${unit}` : "";
  const f = (n: number) => n.toLocaleString("pt-BR");
  if (min != null && max != null) return `${f(min)} a ${f(max)}${u}`;
  if (max != null) return `≤ ${f(max)}${u}`;
  if (min != null) return `≥ ${f(min)}${u}`;
  return "PA";
}

/** Compliance rate = conformes + alertas over all evaluated results (sem_limite excluded). */
export function complianceRate(statuses: ResultStatus[]): number | null {
  const evaluated = statuses.filter((s) => s !== "sem_limite");
  if (evaluated.length === 0) return null;
  const ok = evaluated.filter((s) => s !== "nao_conforme").length;
  return (ok / evaluated.length) * 100;
}
