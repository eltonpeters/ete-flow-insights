export function normalize(s: unknown): string {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export interface Matchable {
  id: string;
  keys: string[]; // already-raw names, codes, aliases
}

export function buildMatcher(items: Matchable[]) {
  const map = new Map<string, string>();
  for (const it of items) for (const k of it.keys) if (k) map.set(normalize(k), it.id);
  return (raw: unknown) => map.get(normalize(raw)) ?? null;
}

export function parseNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim().replace(/[<>≤≥]/g, "").replace(/\s/g, "");
  if (!s || s === "-") return null;
  // pt-BR: "1.234,5" -> 1234.5 ; "0,5" -> 0.5
  const cleaned = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseQualifier(obs: unknown, result: unknown): "<" | ">" | null {
  const txt = `${String(result ?? "")} ${String(obs ?? "")}`.toLowerCase();
  if (txt.includes("<") || txt.includes("abaixo")) return "<";
  if (txt.includes(">") || txt.includes("acima")) return ">";
  return null;
}

const MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Accepts Date, Excel serial number, ISO "YYYY-MM-DD", "DD/MM/YYYY" or month-only "jan/19" / "jan/2019" (day 01). Returns YYYY-MM-DD. */
export function parseDate(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return `${raw.getFullYear()}-${String(raw.getMonth() + 1).padStart(2, "0")}-${String(raw.getDate()).padStart(2, "0")}`;
  }
  if (typeof raw === "number") {
    const ms = Math.round((raw - 25569) * 86400000);
    return new Date(ms).toISOString().slice(0, 10);
  }
  const s = String(raw).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  m = normalize(s).match(/^([a-z]{3})[a-z]*\.?[/\-\s]+(\d{2}|\d{4})$/);
  if (m) {
    const month = MONTHS_PT.indexOf(m[1]!);
    if (month >= 0) {
      const year = m[2]!.length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
      return `${year}-${String(month + 1).padStart(2, "0")}-01`;
    }
  }
  return null;
}

export interface ImportRow {
  line: number;
  pointId: string;
  parameterId: string;
  day: string;
  value: number;
  qualifier: "<" | ">" | null;
  laboratory: string | null;
}

export interface ImportIssue {
  line: number;
  reason: string;
  raw: string;
}

export interface ImportPlan {
  rows: ImportRow[];
  issues: ImportIssue[];
  unknownPoints: Map<string, number>;
  unknownParameters: Map<string, number>;
  collections: { key: string; pointId: string; day: string; laboratory: string | null; rows: ImportRow[] }[];
}

function pick(obj: Record<string, unknown>, names: string[]) {
  const keys = Object.keys(obj);
  for (const n of names) {
    const k = keys.find((x) => normalize(x) === normalize(n));
    if (k !== undefined) return obj[k];
  }
  return undefined;
}

/** Rows follow the "Banco de Dados" sheet: Local, Data, Parametro, VMP, Resultado, Obs, Laboratório, Frequência. */
export function planImport(
  records: Record<string, unknown>[],
  matchPoint: (raw: unknown) => string | null,
  matchParameter: (raw: unknown) => string | null,
): ImportPlan {
  const rows: ImportRow[] = [];
  const issues: ImportIssue[] = [];
  const unknownPoints = new Map<string, number>();
  const unknownParameters = new Map<string, number>();
  records.forEach((rec, i) => {
    const line = i + 2;
    const local = pick(rec, ["Local", "Ponto"]);
    const param = pick(rec, ["Parametro", "Parâmetro"]);
    const rawDate = pick(rec, ["Data"]);
    const rawVal = pick(rec, ["Resultado", "Valor"]);
    const obs = pick(rec, ["Obs", "Observação"]);
    const lab = pick(rec, ["Laboratório", "Laboratorio", "Lab"]);
    if (!local && !param && !rawVal) return;
    const pointId = matchPoint(local);
    const parameterId = matchParameter(param);
    if (!pointId) {
      unknownPoints.set(String(local ?? ""), (unknownPoints.get(String(local ?? "")) ?? 0) + 1);
      issues.push({ line, reason: "Ponto não cadastrado", raw: String(local ?? "") });
      return;
    }
    if (!parameterId) {
      unknownParameters.set(String(param ?? ""), (unknownParameters.get(String(param ?? "")) ?? 0) + 1);
      issues.push({ line, reason: "Parâmetro não cadastrado", raw: String(param ?? "") });
      return;
    }
    const day = parseDate(rawDate);
    if (!day) {
      issues.push({ line, reason: "Data inválida", raw: String(rawDate ?? "") });
      return;
    }
    let value = parseNumber(rawVal);
    if (value === null) value = parseNumber(obs);
    if (value === null) {
      issues.push({ line, reason: "Resultado sem valor numérico", raw: String(rawVal ?? "") });
      return;
    }
    rows.push({
      line,
      pointId,
      parameterId,
      day,
      value,
      qualifier: parseQualifier(obs, rawVal),
      laboratory: lab ? String(lab).trim() : null,
    });
  });
  const groups = new Map<string, ImportPlan["collections"][number]>();
  for (const r of rows) {
    const key = `${r.pointId}|${r.day}|${r.laboratory ?? ""}`;
    const g = groups.get(key) ?? { key, pointId: r.pointId, day: r.day, laboratory: r.laboratory, rows: [] };
    // keep last value for duplicated parameter within same collection
    const idx = g.rows.findIndex((x) => x.parameterId === r.parameterId);
    if (idx >= 0) g.rows[idx] = r;
    else g.rows.push(r);
    groups.set(key, g);
  }
  return { rows, issues, unknownPoints, unknownParameters, collections: [...groups.values()] };
}
