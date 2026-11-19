import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { SimpleSelect } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { limitLabel } from "@/lib/compliance";
import { parametersQuery, planQuery, pointsQuery, type Parameter, type PointRole, type SamplingPoint } from "@/lib/data";
import { FREQUENCIES, FREQUENCY_LABEL, type Frequency } from "@/lib/schedule";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações – Análises ETE" },
      { name: "description", content: "Cadastro de pontos de amostragem, parâmetros, limites de conformidade e plano de coleta." },
      { property: "og:title", content: "Configurações – Análises ETE" },
      { property: "og:description", content: "Pontos, parâmetros, limites e frequências de coleta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context: { queryClient: qc } }) => Promise.all([qc.ensureQueryData(pointsQuery), qc.ensureQueryData(parametersQuery), qc.ensureQueryData(planQuery)]),
  component: Configuracoes,
});

const ROLE_LABEL: Record<PointRole, string> = {
  entrada: "Entrada (esgoto bruto)",
  intermediario: "Etapa intermediária",
  saida: "Saída (efluente tratado)",
  receptor: "Corpo receptor",
};
const UNITS = ["mg/L", "mL/L", "NMP/100mL", "UFC/100mL", "°C", "L/s", "m³/dia", "NTU", "FT", "-"];

const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
const str = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));

function Configuracoes() {
  const { isAdmin } = useAuth();
  return (
    <>
      <PageHeader title="Configurações" subtitle={isAdmin ? "Cadastros da ETE" : "Somente leitura – alterações são feitas por Administradores"} />
      <Tabs defaultValue="parametros">
        <TabsList className="mb-4 grid w-full grid-cols-3 sm:w-auto sm:inline-grid">
          <TabsTrigger value="parametros">Parâmetros</TabsTrigger>
          <TabsTrigger value="pontos">Pontos</TabsTrigger>
          <TabsTrigger value="plano">Plano de coleta</TabsTrigger>
        </TabsList>
        <TabsContent value="parametros"><Parametros /></TabsContent>
        <TabsContent value="pontos"><Pontos /></TabsContent>
        <TabsContent value="plano"><Plano /></TabsContent>
      </Tabs>
    </>
  );
}

function Pontos() {
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { isAdmin } = useAuth();
  const [edit, setEdit] = useState<Partial<SamplingPoint> | null>(null);
  return (
    <div className="surface overflow-x-auto">
      <div className="flex items-center justify-between border-b p-4">
        <h2 className="font-display font-semibold">Pontos de amostragem / etapas</h2>
        {isAdmin && <Button size="sm" onClick={() => setEdit({ role: "intermediario", evaluate_compliance: false, active: true, aliases: [], sort_order: points.length + 1 })}><Plus /> Novo ponto</Button>}
      </div>
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-muted/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr><th className="px-4 py-2">Código</th><th className="px-4 py-2">Nome</th><th className="px-4 py-2">Etapa</th><th className="px-4 py-2">Conformidade</th><th className="px-4 py-2">Ativo</th><th /></tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="px-4 py-2.5 font-semibold text-primary">{p.code}</td>
              <td className="px-4 py-2.5">{p.name}<div className="text-xs text-muted-foreground">{p.description}</div></td>
              <td className="px-4 py-2.5">{ROLE_LABEL[p.role]}</td>
              <td className="px-4 py-2.5">{p.evaluate_compliance ? "Avalia limites" : "Acompanhamento"}</td>
              <td className="px-4 py-2.5">{p.active ? "Sim" : "Não"}</td>
              <td className="px-2 py-2.5 text-right">{isAdmin && <Button variant="ghost" size="icon" aria-label={`Editar ${p.name}`} onClick={() => setEdit(p)}><Pencil /></Button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {edit && <PointDialog value={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function PointDialog({ value, onClose }: { value: Partial<SamplingPoint>; onClose: () => void }) {
  const qc = useQueryClient();
  const [v, setV] = useState({ ...value, aliasesText: (value.aliases ?? []).join(", ") });
  async function save() {
    if (!v.code || !v.name) { toast.error("Informe código e nome."); return; }
    const row = {
      code: v.code.trim().toUpperCase(),
      name: v.name.trim(),
      description: v.description ?? null,
      role: v.role as PointRole,
      evaluate_compliance: Boolean(v.evaluate_compliance),
      active: v.active ?? true,
      sort_order: Number(v.sort_order ?? 0),
      aliases: v.aliasesText.split(",").map((s) => s.trim()).filter(Boolean),
    };
    const { error } = v.id ? await supabase.from("sampling_points").update(row).eq("id", v.id) : await supabase.from("sampling_points").insert(row);
    if (error) { toast.error(error.message); return; }
    toast.success("Ponto salvo.");
    qc.invalidateQueries();
    onClose();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{v.id ? "Editar ponto" : "Novo ponto"}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Código</Label><Input value={v.code ?? ""} onChange={(e) => setV({ ...v, code: e.target.value })} /></div>
            <div className="col-span-2 space-y-1.5"><Label>Nome</Label><Input value={v.name ?? ""} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
          </div>
          <div className="space-y-1.5"><Label>Descrição</Label><Input value={v.description ?? ""} onChange={(e) => setV({ ...v, description: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5"><Label>Etapa</Label>
              <SimpleSelect value={v.role ?? "intermediario"} onChange={(r) => setV({ ...v, role: r as PointRole })} options={(Object.keys(ROLE_LABEL) as PointRole[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))} />
            </div>
            <div className="space-y-1.5"><Label>Ordem</Label><Input type="number" value={v.sort_order ?? 0} onChange={(e) => setV({ ...v, sort_order: Number(e.target.value) })} /></div>
          </div>
          <div className="space-y-1.5"><Label>Nomes alternativos (importação)</Label><Input value={v.aliasesText} onChange={(e) => setV({ ...v, aliasesText: e.target.value })} placeholder="ex.: SAÍDA ETE, saida" /></div>
          <label className="flex items-center justify-between rounded-lg border p-3 text-sm"><span>Avaliar conformidade com os limites</span><Switch checked={Boolean(v.evaluate_compliance)} onCheckedChange={(c) => setV({ ...v, evaluate_compliance: c })} /></label>
          <label className="flex items-center justify-between rounded-lg border p-3 text-sm"><span>Ativo</span><Switch checked={v.active ?? true} onCheckedChange={(c) => setV({ ...v, active: c })} /></label>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancelar</Button><Button onClick={save}>Salvar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Parametros() {
  const { data: params } = useSuspenseQuery(parametersQuery);
  const { isAdmin } = useAuth();
  const [edit, setEdit] = useState<Partial<Parameter> | null>(null);
  return (
    <div className="surface overflow-x-auto">
      <div className="flex items-center justify-between border-b p-4">
        <h2 className="font-display font-semibold">Parâmetros analíticos</h2>
        {isAdmin && <Button size="sm" onClick={() => setEdit({ analysis_type: "interna", alert_pct: 85, decimals: 2, active: true, aliases: [], unit: "mg/L", sort_order: params.length + 1 })}><Plus /> Novo parâmetro</Button>}
      </div>
      <table className="w-full min-w-[820px] text-sm">
        <thead className="bg-muted/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr><th className="px-4 py-2">Sigla</th><th className="px-4 py-2">Nome</th><th className="px-4 py-2">Unidade</th><th className="px-4 py-2">Limite</th><th className="px-4 py-2">Meta</th><th className="px-4 py-2">Remoção mín.</th><th className="px-4 py-2">Tipo</th><th /></tr>
        </thead>
        <tbody>
          {params.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="px-4 py-2.5 font-semibold text-primary">{p.acronym}</td>
              <td className="px-4 py-2.5">{p.name}<div className="text-xs text-muted-foreground">{p.legislation}</div></td>
              <td className="px-4 py-2.5">{p.unit}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">{limitLabel(p.min_value, p.max_value)}</td>
              <td className="px-4 py-2.5">{p.target_value ?? "—"}</td>
              <td className="px-4 py-2.5">{p.removal_min_pct != null ? `${p.removal_min_pct}%` : "—"}</td>
              <td className="px-4 py-2.5">{p.analysis_type === "externa" ? "Externa (laboratório)" : "Interna (bancada/campo)"}</td>
              <td className="px-2 py-2.5 text-right">{isAdmin && <Button variant="ghost" size="icon" aria-label={`Editar ${p.name}`} onClick={() => setEdit(p)}><Pencil /></Button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {edit && <ParamDialog value={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function ParamDialog({ value, onClose }: { value: Partial<Parameter>; onClose: () => void }) {
  const qc = useQueryClient();
  const [v, setV] = useState({
    ...value,
    minT: str(value.min_value),
    maxT: str(value.max_value),
    targetT: str(value.target_value),
    removalT: str(value.removal_min_pct),
    aliasesText: (value.aliases ?? []).join(", "),
  });
  async function save() {
    if (!v.acronym || !v.name) { toast.error("Informe sigla e nome."); return; }
    const row = {
      acronym: v.acronym.trim(),
      name: v.name.trim(),
      unit: v.unit ?? "",
      min_value: num(v.minT),
      max_value: num(v.maxT),
      target_value: num(v.targetT),
      removal_min_pct: num(v.removalT),
      alert_pct: Number(v.alert_pct ?? 85),
      analysis_type: v.analysis_type ?? "interna",
      decimals: Number(v.decimals ?? 2),
      legislation: v.legislation ?? null,
      sort_order: Number(v.sort_order ?? 0),
      aliases: v.aliasesText.split(",").map((s) => s.trim()).filter(Boolean),
    };
    const { error } = v.id ? await supabase.from("parameters").update(row).eq("id", v.id) : await supabase.from("parameters").insert(row);
    if (error) { toast.error(error.message); return; }
    toast.success("Parâmetro salvo. Situações dos resultados recalculadas.");
    qc.invalidateQueries();
    onClose();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{v.id ? "Editar parâmetro" : "Novo parâmetro"}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Sigla</Label><Input value={v.acronym ?? ""} onChange={(e) => setV({ ...v, acronym: e.target.value })} /></div>
            <div className="col-span-2 space-y-1.5"><Label>Nome</Label><Input value={v.name ?? ""} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Unidade</Label><SimpleSelect value={v.unit ?? ""} onChange={(u) => setV({ ...v, unit: u })} options={[...new Set([...(v.unit ? [v.unit] : []), ...UNITS])].map((u) => ({ value: u, label: u }))} /></div>
            <div className="space-y-1.5"><Label>Tipo de análise</Label><SimpleSelect value={v.analysis_type ?? "interna"} onChange={(t) => setV({ ...v, analysis_type: t as Parameter["analysis_type"] })} options={[{ value: "interna", label: "Interna (bancada/campo)" }, { value: "externa", label: "Externa (laboratório)" }]} /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Mínimo</Label><Input inputMode="decimal" value={v.minT} onChange={(e) => setV({ ...v, minT: e.target.value })} placeholder="—" /></div>
            <div className="space-y-1.5"><Label>Máximo</Label><Input inputMode="decimal" value={v.maxT} onChange={(e) => setV({ ...v, maxT: e.target.value })} placeholder="—" /></div>
            <div className="space-y-1.5"><Label>Meta</Label><Input inputMode="decimal" value={v.targetT} onChange={(e) => setV({ ...v, targetT: e.target.value })} placeholder="—" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Alerta (% do máx.)</Label><Input type="number" value={v.alert_pct ?? 85} onChange={(e) => setV({ ...v, alert_pct: Number(e.target.value) })} /></div>
            <div className="space-y-1.5"><Label>Remoção mín. %</Label><Input inputMode="decimal" value={v.removalT} onChange={(e) => setV({ ...v, removalT: e.target.value })} placeholder="—" /></div>
            <div className="space-y-1.5"><Label>Casas decimais</Label><Input type="number" value={v.decimals ?? 2} onChange={(e) => setV({ ...v, decimals: Number(e.target.value) })} /></div>
          </div>
          <div className="space-y-1.5"><Label>Legislação / referência</Label><Input value={v.legislation ?? ""} onChange={(e) => setV({ ...v, legislation: e.target.value })} placeholder="ex.: CONAMA 430, Consema 182" /></div>
          <div className="space-y-1.5"><Label>Nomes alternativos (importação)</Label><Input value={v.aliasesText} onChange={(e) => setV({ ...v, aliasesText: e.target.value })} /></div>
          <p className="text-xs text-muted-foreground">Deixe mínimo e máximo vazios para parâmetros de acompanhamento (PA).</p>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancelar</Button><Button onClick={save}>Salvar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Plano() {
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { data: params } = useSuspenseQuery(parametersQuery);
  const { data: plan } = useSuspenseQuery(planQuery);
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  async function change(pointId: string, parameterId: string, value: string) {
    const existing = plan.find((x) => x.point_id === pointId && x.parameter_id === parameterId);
    const res =
      value === "none"
        ? existing
          ? await supabase.from("point_parameters").delete().eq("id", existing.id)
          : { error: null }
        : existing
          ? await supabase.from("point_parameters").update({ frequency: value as Frequency }).eq("id", existing.id)
          : await supabase.from("point_parameters").insert({ point_id: pointId, parameter_id: parameterId, frequency: value as Frequency });
    if (res.error) { toast.error(res.error.message); return; }
    qc.invalidateQueries();
  }
  const opts = [{ value: "none", label: "—" }, ...FREQUENCIES.map((f) => ({ value: f, label: FREQUENCY_LABEL[f] }))];
  return (
    <div className="surface overflow-x-auto">
      <div className="border-b p-4">
        <h2 className="font-display font-semibold">Matriz de coleta</h2>
        <p className="text-xs text-muted-foreground">Frequência de cada parâmetro em cada ponto. Alimenta a Agenda de pendências.</p>
      </div>
      <table className="w-full min-w-[900px] text-sm">
        <thead className="bg-muted/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="sticky left-0 bg-muted px-4 py-2">Parâmetro</th>
            {points.map((p) => <th key={p.id} className="px-2 py-2 text-center">{p.code}</th>)}
          </tr>
        </thead>
        <tbody>
          {params.map((prm) => (
            <tr key={prm.id} className="border-t">
              <td className="sticky left-0 bg-card px-4 py-2 font-medium">{prm.name}</td>
              {points.map((pt) => {
                const item = plan.find((x) => x.point_id === pt.id && x.parameter_id === prm.id);
                return (
                  <td key={pt.id} className="px-1.5 py-1.5 text-center">
                    {isAdmin ? (
                      <SimpleSelect value={item?.frequency ?? "none"} onChange={(v) => change(pt.id, prm.id, v)} className="h-8 w-[112px] text-xs" options={opts} label={`${prm.name} em ${pt.code}`} />
                    ) : (
                      <span className={item ? "font-medium" : "text-muted-foreground"}>{item ? FREQUENCY_LABEL[item.frequency as Frequency] : "—"}</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
