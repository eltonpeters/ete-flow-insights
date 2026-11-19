import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { EmptyState, SimpleSelect } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { parametersQuery, pointsQuery } from "@/lib/data";
import { buildMatcher, planImport, type ImportPlan } from "@/lib/import";

export const Route = createFileRoute("/_authenticated/importar")({
  head: () => ({
    meta: [
      { title: "Importar histórico – Análises ETE" },
      { name: "description", content: "Importação de análises antigas via planilha XLSX ou CSV no padrão Banco de Dados." },
      { property: "og:title", content: "Importar histórico – Análises ETE" },
      { property: "og:description", content: "Importação de histórico de análises por planilha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context: { queryClient: qc } }) => Promise.all([qc.ensureQueryData(pointsQuery), qc.ensureQueryData(parametersQuery)]),
  component: Importar,
});

type Workbook = import("xlsx").WorkBook;

function Importar() {
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { data: params } = useSuspenseQuery(parametersQuery);
  const { isAdmin, user } = useAuth();
  const qc = useQueryClient();
  const [wb, setWb] = useState<Workbook | null>(null);
  const [fileName, setFileName] = useState("");
  const [sheet, setSheet] = useState("");
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState<number | null>(null);

  const matchPoint = buildMatcher(points.map((p) => ({ id: p.id, keys: [p.code, p.name, ...p.aliases] })));
  const matchParam = buildMatcher(params.map((p) => ({ id: p.id, keys: [p.acronym, p.name, ...p.aliases] })));

  async function onFile(f: File) {
    const XLSX = await import("xlsx");
    const buf = await f.arrayBuffer();
    const book = XLSX.read(buf, { type: "array", cellDates: true });
    setWb(book);
    setFileName(f.name);
    setDone(null);
    const preferred = book.SheetNames.find((n) => n.toLowerCase().includes("banco")) ?? book.SheetNames[0] ?? "";
    analyze(book, preferred);
  }
  async function analyze(book: Workbook, name: string) {
    const XLSX = await import("xlsx");
    setSheet(name);
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(book.Sheets[name]!, { defval: null, raw: true });
    setPlan(planImport(records, matchPoint, matchParam));
  }

  async function run() {
    if (!plan || !user) return;
    setProgress(0);
    try {
      const total = plan.collections.length;
      const chunk = 200;
      let saved = 0;
      for (let i = 0; i < total; i += chunk) {
        const part = plan.collections.slice(i, i + chunk);
        const { data: cols, error } = await supabase
          .from("collections")
          .insert(
            part.map((c) => ({
              point_id: c.pointId,
              collected_at: `${c.day}T09:00:00-03:00`,
              responsible: "Importação de histórico",
              laboratory: c.laboratory,
              source: "importacao",
              notes: `Importado de ${fileName}`,
              created_by: user.id,
            })),
          )
          .select("id");
        if (error) throw error;
        const results = part.flatMap((c, idx) =>
          c.rows.map((r) => ({ collection_id: cols[idx]!.id, parameter_id: r.parameterId, value: r.value, qualifier: r.qualifier })),
        );
        for (let j = 0; j < results.length; j += 1000) {
          const { error: e2 } = await supabase.from("results").insert(results.slice(j, j + 1000));
          if (e2) throw e2;
        }
        saved += results.length;
        setProgress(Math.round(((i + part.length) / total) * 100));
      }
      setDone(saved);
      toast.success(`${saved} resultados importados.`);
      qc.invalidateQueries();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha na importação.");
    } finally {
      setProgress(null);
    }
  }

  if (!isAdmin) return <EmptyState title="Acesso restrito" text="Somente Administradores/Engenheiros podem importar histórico." />;

  return (
    <>
      <PageHeader title="Importar histórico" subtitle="Planilha XLSX ou CSV no padrão da aba “Banco de Dados”." />
      <div className="surface p-5">
        <p className="text-sm text-muted-foreground">
          Colunas esperadas: <b>Local, Data, Parametro, VMP, Resultado, Obs, Laboratório, Frequência</b>. Qualificadores como “&lt;0,1” ou “&gt;” na coluna Obs são mantidos.
          Linhas do mesmo ponto, data e laboratório viram uma coleta.
        </p>
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center hover:border-primary">
          <FileUp className="size-8 text-primary" />
          <span className="font-semibold">{fileName || "Escolher arquivo .xlsx ou .csv"}</span>
          <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
        {wb && wb.SheetNames.length > 1 && (
          <div className="mt-4 flex items-center gap-3">
            <span className="text-sm font-medium">Aba:</span>
            <SimpleSelect value={sheet} onChange={(v) => analyze(wb, v)} className="w-64" options={wb.SheetNames.map((n) => ({ value: n, label: n }))} />
          </div>
        )}
      </div>

      {plan && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="surface p-5">
            <h2 className="font-display text-lg font-semibold">Pré-visualização</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-ok-soft p-3"><dt className="text-ok-foreground">Resultados válidos</dt><dd className="font-display text-2xl font-bold">{plan.rows.length.toLocaleString("pt-BR")}</dd></div>
              <div className="rounded-lg bg-accent p-3"><dt className="text-accent-foreground">Coletas</dt><dd className="font-display text-2xl font-bold">{plan.collections.length.toLocaleString("pt-BR")}</dd></div>
              <div className="col-span-2 rounded-lg bg-warn-soft p-3"><dt className="text-warn-foreground">Linhas ignoradas</dt><dd className="font-display text-2xl font-bold">{plan.issues.length.toLocaleString("pt-BR")}</dd></div>
            </dl>
            {done != null ? (
              <div className="mt-4 flex items-center gap-2 font-semibold text-ok-foreground"><CheckCircle2 /> {done.toLocaleString("pt-BR")} resultados importados.</div>
            ) : progress != null ? (
              <div className="mt-4 space-y-2"><Progress value={progress} /><p className="text-xs text-muted-foreground">Importando… {progress}%</p></div>
            ) : (
              <Button className="mt-4 w-full" size="lg" disabled={!plan.rows.length} onClick={run}>
                {progress != null && <Loader2 className="animate-spin" />}Importar {plan.rows.length.toLocaleString("pt-BR")} resultados
              </Button>
            )}
          </div>
          <div className="surface p-5">
            <h2 className="font-display text-lg font-semibold">Itens não reconhecidos</h2>
            <p className="mt-1 text-xs text-muted-foreground">Cadastre-os em Configurações (ou adicione como nome alternativo) e escolha o arquivo de novo.</p>
            {[["Pontos", plan.unknownPoints], ["Parâmetros", plan.unknownParameters]].map(([title, map]) => (
              <div key={title as string} className="mt-4">
                <div className="text-sm font-semibold">{title as string}</div>
                {(map as Map<string, number>).size === 0 ? (
                  <p className="text-sm text-muted-foreground">Todos reconhecidos.</p>
                ) : (
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {[...(map as Map<string, number>).entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => (
                      <li key={k} className="rounded-md border bg-muted px-2 py-1 text-xs">{k || "(vazio)"} · {n}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
