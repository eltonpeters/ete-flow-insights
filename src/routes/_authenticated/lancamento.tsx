import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { ArrowLeft, Check, Cloud, CloudRain, Loader2, Paperclip, Plus, Sun } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { StatusBadge } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { evaluateStatus, limitLabel, type ResultStatus } from "@/lib/compliance";
import { lastResultsQuery, parametersQuery, planQuery, pointsQuery, type Parameter, type Weather } from "@/lib/data";
import { parseNumber } from "@/lib/import";
import { agendaItem, FREQUENCY_LABEL, localDay, type Frequency } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/lancamento")({
  validateSearch: z.object({ ponto: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Lançar análise – Análises ETE" },
      { name: "description", content: "Formulário rápido para registrar resultados de coleta por ponto de amostragem." },
      { property: "og:title", content: "Lançar análise – Análises ETE" },
      { property: "og:description", content: "Registro rápido de resultados de coleta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context: { queryClient: qc } }) =>
    Promise.all([qc.ensureQueryData(pointsQuery), qc.ensureQueryData(parametersQuery), qc.ensureQueryData(planQuery), qc.ensureQueryData(lastResultsQuery)]),
  component: Lancamento,
});

const WEATHER: { v: Weather; label: string; icon: typeof Sun }[] = [
  { v: "sol", label: "Sol", icon: Sun },
  { v: "nublado", label: "Nublado", icon: Cloud },
  { v: "chuva", label: "Chuva", icon: CloudRain },
];

interface Entry {
  raw: string;
  qualifier: "=" | "<" | ">";
  action: string;
}

function nowTime() {
  return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
}

function Lancamento() {
  const { ponto } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { fullName, user } = useAuth();
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { data: params } = useSuspenseQuery(parametersQuery);
  const { data: plan } = useSuspenseQuery(planQuery);
  const { data: last } = useSuspenseQuery(lastResultsQuery);

  const point = points.find((p) => p.id === ponto);
  const [day, setDay] = useState(localDay(new Date()));
  const [time, setTime] = useState(nowTime());
  const [responsible, setResponsible] = useState("");
  const [weather, setWeather] = useState<Weather | null>(null);
  const [labInput, setLab] = useState<string | null>(null);
  const [report, setReport] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [extra, setExtra] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!responsible && fullName) setResponsible(fullName);
  }, [fullName, responsible]);
  useEffect(() => {
    setEntries({});
    setExtra([]);
  }, [ponto]);

  const today = localDay(new Date());
  const rows = useMemo(() => {
    if (!point) return [];
    const lastMap = new Map(last.map((l) => [`${l.point_id}|${l.parameter_id}`, l.last_at]));
    const planned = plan.filter((p) => p.point_id === point.id);
    const list = planned.map((pp) => {
      const prm = params.find((x) => x.id === pp.parameter_id)!;
      const ag = agendaItem({ pointId: pp.point_id, parameterId: pp.parameter_id, frequency: pp.frequency as Frequency }, lastMap.get(`${pp.point_id}|${pp.parameter_id}`) ?? null, today);
      return { prm, pp, due: ag.state === "atrasado" || ag.state === "hoje", freq: pp.frequency as Frequency };
    });
    for (const id of extra) {
      const prm = params.find((x) => x.id === id);
      if (prm && !list.some((l) => l.prm.id === id)) list.push({ prm, pp: undefined as never, due: true, freq: undefined as never });
    }
    return list.sort((a, b) => Number(b.due) - Number(a.due) || a.prm.sort_order - b.prm.sort_order);
  }, [point, plan, params, last, extra, today]);

  function limitsFor(prm: Parameter, pp?: { min_value: number | null; max_value: number | null }) {
    return { min: pp?.min_value ?? prm.min_value, max: pp?.max_value ?? prm.max_value };
  }
  function statusOf(prm: Parameter, pp: { min_value: number | null; max_value: number | null } | undefined, raw: string): ResultStatus | null {
    const v = parseNumber(raw);
    if (v === null) return null;
    if (!point?.evaluate_compliance) return "sem_limite";
    const { min, max } = limitsFor(prm, pp);
    return evaluateStatus(v, min, max, prm.alert_pct);
  }

  const filled = rows.filter((r) => parseNumber(entries[r.prm.id]?.raw ?? "") !== null);
  const hasExternal = filled.some((r) => r.prm.analysis_type === "externa");
  const lab = labInput ?? (hasExternal ? "CISAM" : "ETE (bancada)");
  const missingAction = filled.filter((r) => statusOf(r.prm, r.pp, entries[r.prm.id]!.raw) === "nao_conforme" && !entries[r.prm.id]!.action.trim());

  function setEntry(id: string, patch: Partial<Entry>) {
    setEntries((e) => ({ ...e, [id]: { raw: "", qualifier: "=", action: "", ...e[id], ...patch } }));
  }

  async function save() {
    if (!point || !user) return;
    if (!filled.length) { toast.error("Informe ao menos um resultado."); return; }
    if (!weather) { toast.error("Selecione a condição climática."); return; }
    if (missingAction.length) { toast.error("Descreva a ação corretiva dos resultados fora do padrão."); return; }
    setSaving(true);
    try {
      const collectedAt = new Date(`${day}T${time}:00-03:00`).toISOString();
      let filePath: string | null = null;
      if (file) {
        filePath = `${user.id}/${point.code}/${day}-${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const up = await supabase.storage.from("laudos").upload(filePath, file);
        if (up.error) throw up.error;
      }
      const { data: col, error } = await supabase
        .from("collections")
        .insert({
          point_id: point.id,
          collected_at: collectedAt,
          responsible,
          weather,
          laboratory: lab.trim() || null,
          report_number: report.trim() || null,
          report_file_path: filePath,
          notes: notes || null,
          created_by: user.id,
        })
        .select("id")
        .single();
      if (error) throw error;
      const { error: e2 } = await supabase.from("results").insert(
        filled.map((r) => {
          const en = entries[r.prm.id]!;
          return {
            collection_id: col.id,
            parameter_id: r.prm.id,
            value: parseNumber(en.raw)!,
            qualifier: en.qualifier === "=" ? null : en.qualifier,
            corrective_action: en.action.trim() || null,
          };
        }),
      );
      if (e2) throw e2;
      toast.success(`${filled.length} resultado(s) salvos para ${point.name}.`);
      await qc.invalidateQueries();
      setEntries({});
      setNotes("");
      setReport("");
      setFile(null);
      setLab(null);
      navigate({ to: "/agenda" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (!point) {
    return (
      <>
        <PageHeader title="Lançar análise" subtitle="Escolha o ponto de coleta" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {points.filter((p) => p.active).map((p) => (
            <button
              key={p.id}
              onClick={() => navigate({ to: "/lancamento", search: { ponto: p.id } })}
              className="surface flex flex-col items-start gap-1 p-5 text-left transition-colors hover:border-primary"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-primary">{p.code}</span>
              <span className="font-display text-lg font-semibold">{p.name}</span>
              <span className="text-sm text-muted-foreground">{plan.filter((x) => x.point_id === p.id).length} parâmetros no plano</span>
            </button>
          ))}
        </div>
      </>
    );
  }

  const notInPlan = params.filter((p) => p.active && !rows.some((r) => r.prm.id === p.id));

  return (
    <>
      <button onClick={() => navigate({ to: "/lancamento", search: {} })} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
        <ArrowLeft className="size-4" /> Trocar ponto
      </button>
      <PageHeader title={point.name} subtitle={point.evaluate_compliance ? "Ponto com avaliação de conformidade" : "Ponto de acompanhamento (sem limite de lançamento)"} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="order-2 space-y-3 lg:order-1">
          {rows.map(({ prm, pp, due, freq }) => {
            const en = entries[prm.id] ?? { raw: "", qualifier: "=", action: "" };
            const st = statusOf(prm, pp, en.raw);
            const { min, max } = limitsFor(prm, pp);
            return (
              <div key={prm.id} className={cn("surface p-4", st && st !== "sem_limite" && "border-2", st === "conforme" && "border-ok", st === "alerta" && "border-warn", st === "nao_conforme" && "border-bad")}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{prm.name}</span>
                      {due && freq && <span className="rounded bg-accent px-1.5 py-0.5 text-[11px] font-bold uppercase text-accent-foreground">pendente</span>}
                      {prm.analysis_type === "externa" && <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">laboratório</span>}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {freq ? FREQUENCY_LABEL[freq] : "Fora do plano"} · Limite: {point.evaluate_compliance ? limitLabel(min, max, prm.unit) : "PA"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={en.qualifier} onValueChange={(v) => setEntry(prm.id, { qualifier: v as Entry["qualifier"] })}>
                      <SelectTrigger className="h-12 w-16 bg-card text-base" aria-label={`Qualificador ${prm.name}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="=">=</SelectItem>
                        <SelectItem value="<">&lt;</SelectItem>
                        <SelectItem value=">">&gt;</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="flex items-center gap-2">
                      <Input
                        inputMode="decimal"
                        aria-label={`Resultado ${prm.name}`}
                        value={en.raw}
                        onChange={(e) => setEntry(prm.id, { raw: e.target.value })}
                        placeholder="0,0"
                        className={cn("h-12 w-32 border-2 text-right text-lg font-semibold", st ? `field-${st}` : "field-sem_limite")}
                      />
                      <span className="w-[72px] text-xs font-medium text-muted-foreground">{prm.unit !== "-" ? prm.unit : ""}</span>
                    </div>
                  </div>
                </div>
                {st && st !== "sem_limite" && (
                  <div className="mt-2 flex justify-end"><StatusBadge status={st} /></div>
                )}
                {st === "nao_conforme" && (
                  <div className="mt-3 space-y-1.5">
                    <Label htmlFor={`a-${prm.id}`} className="text-bad-foreground">Observação / Ação corretiva (obrigatória)</Label>
                    <Textarea id={`a-${prm.id}`} value={en.action} onChange={(e) => setEntry(prm.id, { action: e.target.value })} placeholder="Ex.: recoleta programada, descarte de lodo, ajuste de vazão…" className="border-bad bg-card" />
                  </div>
                )}
              </div>
            );
          })}
          {notInPlan.length > 0 && (
            <Select value="" onValueChange={(v) => setExtra((x) => [...x, v])}>
              <SelectTrigger className="h-11 border-dashed bg-card" aria-label="Adicionar parâmetro">
                <span className="flex items-center gap-2 text-muted-foreground"><Plus className="size-4" /> Adicionar parâmetro fora do plano</span>
              </SelectTrigger>
              <SelectContent>
                {notInPlan.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>

        <aside className="order-1 space-y-4 lg:order-2">
          <div className="surface space-y-4 p-4 lg:sticky lg:top-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="d">Data</Label>
                <Input id="d" type="date" value={day} onChange={(e) => setDay(e.target.value)} className="h-11" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="t">Hora</Label>
                <Input id="t" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-11" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r">Responsável técnico / operador</Label>
              <Input id="r" value={responsible} onChange={(e) => setResponsible(e.target.value)} className="h-11" />
            </div>
            <div className="space-y-1.5">
              <Label>Condição climática</Label>
              <div className="grid grid-cols-3 gap-2">
                {WEATHER.map((w) => (
                  <Button key={w.v} type="button" variant="field" data-active={weather === w.v} onClick={() => setWeather(w.v)} className="flex-col justify-center gap-1 py-2">
                    <w.icon className="!size-5" />
                    <span className="text-xs">{w.label}</span>
                  </Button>
                ))}
              </div>
              {weather === "chuva" && <p className="text-xs text-muted-foreground">Chuva registrada: ajuda a justificar diluição e aumento de vazão.</p>}
            </div>
            {(
              <div className="space-y-3 rounded-lg border border-dashed p-3">
                <div className="text-sm font-semibold">Laboratório e laudo</div>
                <div className="space-y-1.5">
                  <Label htmlFor="lab">Laboratório</Label>
                  <Input id="lab" list="labs" value={lab} onChange={(e) => setLab(e.target.value)} placeholder="Escolha ou digite um novo" className="h-10" />
                  <datalist id="labs">
                    {["CISAM", "PROJELAB", "ETE (bancada)"].map((l) => <option key={l} value={l} />)}
                  </datalist>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rep">Nº do laudo</Label>
                  <Input id="rep" value={report} onChange={(e) => setReport(e.target.value)} className="h-10" />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-primary">
                  <Paperclip className="size-4" />
                  {file ? file.name : "Anexar laudo (PDF/imagem)"}
                  <input type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="n">Observações gerais</Label>
              <Textarea id="n" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Aspecto, odor, ocorrências…" />
            </div>
            <Button onClick={save} disabled={saving} size="lg" className="hidden h-12 w-full text-base lg:inline-flex">
              {saving ? <Loader2 className="animate-spin" /> : <Check />} Salvar {filled.length ? `${filled.length} resultado(s)` : ""}
            </Button>
            {missingAction.length > 0 && <p className="text-xs font-medium text-bad-foreground">{missingAction.length} resultado(s) fora do padrão sem ação corretiva.</p>}
          </div>
        </aside>
      </div>
      <div className="fixed inset-x-0 bottom-[62px] z-20 border-t bg-card/95 p-3 backdrop-blur lg:hidden">
        <Button onClick={save} disabled={saving} size="lg" className="h-12 w-full text-base">
          {saving ? <Loader2 className="animate-spin" /> : <Check />} Salvar {filled.length ? `${filled.length} resultado(s)` : ""}
        </Button>
      </div>
      <div className="h-20 lg:hidden" />
    </>
  );
}
