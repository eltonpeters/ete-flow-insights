export function fmtNum(v: number | null | undefined, decimals = 2) {
  if (v == null || Number.isNaN(v)) return "—";
  if (Math.abs(v) >= 100000) return v.toLocaleString("pt-BR", { notation: "scientific", maximumFractionDigits: 2 } as Intl.NumberFormatOptions);
  return v.toLocaleString("pt-BR", { maximumFractionDigits: decimals, minimumFractionDigits: 0 });
}
export function fmtPct(v: number | null | undefined, decimals = 1) {
  if (v == null || Number.isNaN(v)) return "—";
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}%`;
}
const tz = "America/Sao_Paulo";
export function fmtDate(iso: string | Date) {
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: tz });
}
export function fmtDateTime(iso: string | Date) {
  return new Date(iso).toLocaleString("pt-BR", { timeZone: tz, dateStyle: "short", timeStyle: "short" });
}
export function fmtDay(day: string) {
  const [y, m, d] = day.split("-");
  return `${d}/${m}/${y}`;
}
export function fmtMonth(key: string) {
  const [y, m] = key.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" });
}
export const WEATHER_LABEL = { sol: "Sol", nublado: "Nublado", chuva: "Chuva" } as const;
