import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Paperclip, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { PeriodFilter, SimpleSelect, StatusBadge, WeatherIcon } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { usePeriod } from "@/hooks/use-period";
import { limitLabel, STATUS_META, type ResultStatus } from "@/lib/compliance";
import { parametersQuery, planQuery, pointsQuery, resultsQuery, type ResultRow } from "@/lib/data";
import { downloadBlob, toCsv } from "@/lib/download";
import { fmtDateTime, fmtNum, WEATHER_LABEL } from "@/lib/format";
import { FREQUENCY_LABEL, localDay, type Frequency } from "@/lib/schedule";

export const Route = createFileRoute("/_authenticated/historico")({
  head: () => ({
    meta: [
      { title: "Histórico de análises – Análises ETE" },
      { name: "description", content: "Consulta, filtros e exportação em Excel/CSV de todos os resultados de análise." },
      { property: "og:title", content: "Histórico de análises – Análises ETE" },
      { property: "og:description", content: "Consulta e exportação dos resultados de análise." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context: { queryClient: qc } }) => Promise.all([qc.ensureQueryData(pointsQuery), qc.ensureQueryData(parametersQuery), qc.ensureQueryData(planQuery)]),
  component: Historico,
});

function Historico() {
  const { data: points } = useSuspenseQuery(pointsQuery);
  const { data: params } = useSuspenseQuery(parametersQuery);
  const { data: plan } = useSuspenseQuery(planQuery);
  const { isAdmin, user } = useAuth();
  const qc = useQueryClient();
  const p = usePeriod("365d");
  const [pointId, setPointId] = useState("all");
  const [paramId, setParamId] = useState("all");
  const [status, setStatus] = useState("all");
  const [limit, setLimit] = useState(100);

  const { data: rows = [], isFetching } = useQuery({
    ...resultsQuery({
      from: p.range.from,
      to: p.range.to,
      pointIds: pointId === "all" ? undefined : [pointId],
      parameterIds: paramId === "all" ? undefined : [paramId],
    }),
    placeholderData: keepPreviousData,
  });
  const list = useMemo(
    () => (status === "all" ? rows : rows.filter((r) => r.status === status)).slice().sort((a, b) => (b.collected_at ?? "").localeCompare(a.collected_at ?? "")),
    [rows, status],
  );
  const paramMap = new Map(params.map((x) => [x.id, x]));
  const pointMap = new Map(points.map((x) => [x.id, x]));

  function exportRows() {
    return list.map((r) => {
      const prm = paramMap.get(r.parameter_id!);
      const pt = pointMap.get(r.point_id!);
      const pp = plan.find((x) => x.point_id === r.point_id && x.parameter_id === r.parameter_id);
      return {
        Local: pt?.name ?? r.point_name,
        Data: localDay(r.collected_at!),
        Hora: new Date(r.collected_at!).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }),
        Parametro: r.parameter_name,
        Unidade: r.unit,
        VMP: pt?.evaluate_compliance ? limitLabel(pp?.min_value ?? prm?.min_value, pp?.max_value ?? prm?.max_value) : "PA",
        Resultado: Number(r.value),
        Obs: r.qualifier ?? "",
        Laboratório: r.laboratory ?? "",
        Laudo: r.report_number ?? "",
        Frequência: pp ? FREQUENCY_LABEL[pp.frequency as Frequency] : "Não Listado",
        Situação: STATUS_META[r.status as ResultStatus].label,
        "Ação corretiva": r.corrective_action ?? "",
        Responsável: r.responsible ?? "",
        Clima: r.weather ? WEATHER_LABEL[r.weather] : "",
      };
    });
  }
  function csv() {
    downloadBlob(new Blob([toCsv(exportRows())], { type: "text/csv;charset=utf-8" }), `analises-ete-${p.range.fromDay}_${p.range.toDay}.csv`);
  }
  async function xlsx() {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(exportRows());
    ws["!cols"] = [8, 11, 6, 26, 10, 12, 11, 5, 14, 16, 12, 22, 40, 18, 9].map((w) => ({ wch: w }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Banco de Dados");
    const out = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    downloadBlob(new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `analises-ete-${p.range.fromDay}_${p.range.toDay}.xlsx`);
  }
  async function remove(r: ResultRow) {
    if (!confirm(`Excluir o resultado de ${r.parameter_name} (${fmtDateTime(r.collected_at!)})?`)) return;
    const { error } = await supabase.from("results").delete().eq("id", r.id!);
    if (error) { toast.error(error.message); return; }
    toast.success("Resultado excluído.");
    qc.invalidateQueries();
  }
  async function openReport(r: ResultRow) {
    const { data: col } = await supabase.from("collections").select("report_file_path").eq("id", r.collection_id!).single();
    if (!col?.report_file_path) { toast.info("Esta coleta não tem laudo anexado."); return; }
    const { data, error } = await supabase.storage.from("laudos").createSignedUrl(col.report_file_path, 120);
    if (error) { toast.error(error.message); return; }
    window.location.assign(data.signedUrl);
  }

  return (
    <>
      <PageHeader
        title="Histórico de análises"
        subtitle={isFetching ? "Carregando…" : `${list.length.toLocaleString("pt-BR")} resultados`}
        actions={
          <>
            <Button variant="outline" onClick={csv} disabled={!list.length}><Download /> CSV</Button>
            <Button onClick={xlsx} disabled={!list.length}><FileSpreadsheet /> Excel</Button>
          </>
        }
      />
      <div className="mb-4 flex flex-col gap-3">
        <PeriodFilter value={p.period} onChange={p.setPeriod} from={p.from} to={p.to} onFrom={p.setFrom} onTo={p.setTo} />
        <div className="grid gap-2 sm:grid-cols-3">
          <SimpleSelect value={pointId} onChange={setPointId} label="Ponto" options={[{ value: "all", label: "Todos os pontos" }, ...points.map((x) => ({ value: x.id, label: x.name }))]} />
          <SimpleSelect value={paramId} onChange={setParamId} label="Parâmetro" options={[{ value: "all", label: "Todos os parâmetros" }, ...params.map((x) => ({ value: x.id, label: x.name }))]} />
          <SimpleSelect
            value={status}
            onChange={setStatus}
            label="Situação"
            options={[{ value: "all", label: "Todas as situações" }, ...(Object.keys(STATUS_META) as ResultStatus[]).map((s) => ({ value: s, label: STATUS_META[s].label }))]}
          />
        </div>
      </div>

      <div className="surface overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-muted/70">
            <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3">Data / hora</th>
              <th className="px-4 py-3">Ponto</th>
              <th className="px-4 py-3">Parâmetro</th>
              <th className="px-4 py-3 text-right">Resultado</th>
              <th className="px-4 py-3">Situação</th>
              <th className="px-4 py-3">Responsável</th>
              <th className="px-4 py-3">Lab. / laudo</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {list.slice(0, limit).map((r) => (
              <tr key={r.id} className="border-t align-top">
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex items-center gap-2">{fmtDateTime(r.collected_at!)} <WeatherIcon w={r.weather} className="size-4 text-muted-foreground" /></div>
                </td>
                <td className="px-4 py-3 font-medium">{r.point_name}</td>
                <td className="px-4 py-3">
                  {r.parameter_name}
                  {r.corrective_action && <div className="mt-1 max-w-xs text-xs text-muted-foreground">Ação: {r.corrective_action}</div>}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">
                  {r.qualifier ?? ""}{fmtNum(Number(r.value), paramMap.get(r.parameter_id!)?.decimals ?? 2)} <span className="font-normal text-muted-foreground">{r.unit !== "-" ? r.unit : ""}</span>
                </td>
                <td className="px-4 py-3"><StatusBadge status={r.status as ResultStatus} short /></td>
                <td className="px-4 py-3 text-muted-foreground">{r.responsible}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  <div>{r.laboratory}</div>
                  {r.report_number && (
                    <button onClick={() => openReport(r)} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      <Paperclip className="size-3" />{r.report_number}
                    </button>
                  )}
                </td>
                <td className="px-2 py-3 text-right">
                  {(isAdmin || r.created_by === user?.id) && (
                    <Button variant="ghost" size="icon" onClick={() => remove(r)} aria-label="Excluir resultado"><Trash2 className="text-muted-foreground" /></Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && !isFetching && <div className="p-8 text-center text-sm text-muted-foreground">Nenhum resultado com estes filtros.</div>}
      </div>
      {list.length > limit && (
        <div className="mt-4 text-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + 200)}>Mostrar mais ({list.length - limit} restantes)</Button>
        </div>
      )}
    </>
  );
}
