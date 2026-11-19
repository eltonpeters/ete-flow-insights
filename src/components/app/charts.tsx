import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Parameter, ResultRow, SamplingPoint } from "@/lib/data";
import { fmtDay, fmtMonth, fmtNum } from "@/lib/format";
import { localDay } from "@/lib/schedule";
import type { MonthlyEfficiency } from "@/lib/efficiency";

export const POINT_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "oklch(0.55 0.15 330)", "oklch(0.45 0.02 240)"];

const axis = { fontSize: 12, fill: "var(--muted-foreground)" };
const tooltipStyle = {
  contentStyle: { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 },
  labelStyle: { fontWeight: 600, color: "var(--foreground)" },
};

export function TimeSeriesChart({
  rows,
  parameter,
  points,
  height = 320,
}: {
  rows: ResultRow[];
  parameter: Parameter;
  points: SamplingPoint[];
  height?: number;
}) {
  const relevant = rows.filter((r) => r.parameter_id === parameter.id);
  const pointIds = points.filter((p) => relevant.some((r) => r.point_id === p.id));
  const byDay = new Map<string, Record<string, number | string>>();
  for (const r of relevant) {
    const d = localDay(r.collected_at!);
    const o = byDay.get(d) ?? { day: d };
    o[r.point_code!] = Number(r.value);
    byDay.set(d, o);
  }
  const data = [...byDay.values()].sort((a, b) => String(a["day"]).localeCompare(String(b["day"])));
  const log = ["ECOLI", "CT"].includes(parameter.acronym);
  if (!data.length) return <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">Sem dados no período.</div>;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="day" tickFormatter={(d) => fmtDay(d).slice(0, 5)} tick={axis} minTickGap={24} />
        <YAxis tick={axis} width={56} scale={log ? "log" : "auto"} domain={log ? ["auto", "auto"] : [0, "auto"]} allowDataOverflow={false} tickFormatter={(v) => fmtNum(v, 1)} />
        <Tooltip {...tooltipStyle} labelFormatter={(d) => fmtDay(String(d))} formatter={(v: number, n) => [`${fmtNum(v, parameter.decimals)} ${parameter.unit}`, n]} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {parameter.max_value != null && (
          <ReferenceLine y={parameter.max_value} stroke="var(--bad)" strokeDasharray="6 4" strokeWidth={2} label={{ value: `Máx ${fmtNum(parameter.max_value)}`, position: "insideTopRight", fill: "var(--bad)", fontSize: 11 }} />
        )}
        {parameter.min_value != null && (
          <ReferenceLine y={parameter.min_value} stroke="var(--bad)" strokeDasharray="6 4" strokeWidth={2} label={{ value: `Mín ${fmtNum(parameter.min_value)}`, position: "insideBottomRight", fill: "var(--bad)", fontSize: 11 }} />
        )}
        {parameter.target_value != null && (
          <ReferenceLine y={parameter.target_value} stroke="var(--ok)" strokeDasharray="2 4" label={{ value: "Meta", position: "insideTopLeft", fill: "var(--ok)", fontSize: 11 }} />
        )}
        {pointIds.map((p) => (
          <Line
            key={p.id}
            type="monotone"
            dataKey={p.code}
            name={p.name}
            stroke={POINT_COLORS[(p.sort_order - 1 + POINT_COLORS.length) % POINT_COLORS.length]}
            strokeWidth={2}
            dot={{ r: 2.5 }}
            connectNulls
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function InOutEfficiencyChart({ data, parameter, height = 340 }: { data: MonthlyEfficiency[]; parameter: Parameter; height?: number }) {
  if (!data.length) return <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">Sem pares de entrada e saída no período.</div>;
  const rows = data.map((d) => ({ ...d, label: fmtMonth(d.month) }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={rows} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={axis} />
        <YAxis yAxisId="c" tick={axis} width={56} tickFormatter={(v) => fmtNum(v, 0)} />
        <YAxis yAxisId="e" orientation="right" tick={axis} width={44} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
        <Tooltip
          {...tooltipStyle}
          formatter={(v: number, n: string) => (n === "Eficiência" ? [`${fmtNum(v, 1)}%`, n] : [`${fmtNum(v, parameter.decimals)} ${parameter.unit}`, n])}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar yAxisId="c" dataKey="inflow" name="Entrada (bruto)" fill="var(--chart-3)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        <Bar yAxisId="c" dataKey="outflow" name="Saída (tratado)" fill="var(--chart-1)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        <Line yAxisId="e" dataKey="efficiency" name="Eficiência" stroke="var(--ok)" strokeWidth={3} dot={{ r: 4 }} isAnimationActive={false} />
        {parameter.removal_min_pct != null && (
          <ReferenceLine yAxisId="e" y={parameter.removal_min_pct} stroke="var(--ok)" strokeDasharray="6 4" label={{ value: `Mín. ${parameter.removal_min_pct}%`, position: "insideBottomRight", fill: "var(--ok)", fontSize: 11 }} />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function StageProfileChart({ data, parameter, height = 280 }: { data: { name: string; value: number | null }[]; parameter: Parameter; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" tick={{ ...axis, fontSize: 11 }} interval={0} />
        <YAxis tick={axis} width={56} tickFormatter={(v) => fmtNum(v, 0)} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => [`${fmtNum(v, parameter.decimals)} ${parameter.unit}`, "Média"]} />
        <Bar dataKey="value" fill="var(--chart-2)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
        {parameter.max_value != null && <ReferenceLine y={parameter.max_value} stroke="var(--bad)" strokeDasharray="6 4" strokeWidth={2} />}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
