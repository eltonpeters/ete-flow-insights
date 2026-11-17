export type Frequency = "diaria" | "semanal" | "quinzenal" | "mensal" | "bimestral" | "trimestral" | "semestral";

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  diaria: "Diária",
  semanal: "Semanal",
  quinzenal: "Quinzenal",
  mensal: "Mensal",
  bimestral: "Bimestral",
  trimestral: "Trimestral",
  semestral: "Semestral",
};
export const FREQUENCIES = Object.keys(FREQUENCY_LABEL) as Frequency[];

/** Local calendar date (America/Sao_Paulo) as YYYY-MM-DD. */
export function localDay(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(date);
}

function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function addMonths(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1, 12));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0, 12)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return target.toISOString().slice(0, 10);
}
export function diffDays(a: string, b: string) {
  return Math.round((new Date(`${a}T12:00:00Z`).getTime() - new Date(`${b}T12:00:00Z`).getTime()) / 86400000);
}

export function nextDue(lastDay: string, f: Frequency): string {
  switch (f) {
    case "diaria": return addDays(lastDay, 1);
    case "semanal": return addDays(lastDay, 7);
    case "quinzenal": return addDays(lastDay, 15);
    case "mensal": return addMonths(lastDay, 1);
    case "bimestral": return addMonths(lastDay, 2);
    case "trimestral": return addMonths(lastDay, 3);
    case "semestral": return addMonths(lastDay, 6);
  }
}

export type AgendaState = "atrasado" | "hoje" | "proximo" | "em_dia";

export interface AgendaItem {
  pointId: string;
  parameterId: string;
  frequency: Frequency;
  lastDay: string | null;
  dueDay: string;
  state: AgendaState;
  daysLate: number;
}

export function agendaItem(
  plan: { pointId: string; parameterId: string; frequency: Frequency },
  lastAt: string | null,
  today: string,
  soonDays = 3,
): AgendaItem {
  const lastDay = lastAt ? localDay(lastAt) : null;
  const dueDay = lastDay ? nextDue(lastDay, plan.frequency) : today;
  const delta = diffDays(today, dueDay);
  let state: AgendaState;
  if (lastDay === today) state = "em_dia";
  else if (delta > 0) state = "atrasado";
  else if (delta === 0) state = "hoje";
  else if (-delta <= soonDays) state = "proximo";
  else state = "em_dia";
  return { ...plan, lastDay, dueDay, state, daysLate: Math.max(0, delta) };
}
