import { localDay } from "./schedule";

export type PeriodKey = "7d" | "30d" | "90d" | "365d" | "custom";
export const PERIOD_LABEL: Record<PeriodKey, string> = {
  "7d": "7 dias",
  "30d": "30 dias",
  "90d": "Trimestre",
  "365d": "Ano",
  custom: "Personalizado",
};

export function periodRange(key: PeriodKey, customFrom?: string, customTo?: string) {
  const today = localDay(new Date());
  if (key === "custom" && customFrom && customTo) {
    return { fromDay: customFrom, toDay: customTo, ...toIso(customFrom, customTo) };
  }
  const days = key === "7d" ? 7 : key === "30d" ? 30 : key === "365d" ? 365 : 90;
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days + 1);
  const fromDay = d.toISOString().slice(0, 10);
  return { fromDay, toDay: today, ...toIso(fromDay, today) };
}

function toIso(fromDay: string, toDay: string) {
  return { from: `${fromDay}T00:00:00-03:00`, to: `${toDay}T23:59:59-03:00` };
}
