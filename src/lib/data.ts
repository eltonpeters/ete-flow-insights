import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type T = Database["public"]["Tables"];
export type SamplingPoint = T["sampling_points"]["Row"];
export type Parameter = T["parameters"]["Row"];
export type PlanItem = T["point_parameters"]["Row"];
export type Collection = T["collections"]["Row"];
export type ResultRow = Database["public"]["Views"]["v_results"]["Row"];
export type PointRole = Database["public"]["Enums"]["point_role"];
export type Weather = Database["public"]["Enums"]["weather_condition"];

export const pointsQuery = queryOptions({
  queryKey: ["points"],
  queryFn: async () => {
    const { data, error } = await supabase.from("sampling_points").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
});

export const parametersQuery = queryOptions({
  queryKey: ["parameters"],
  queryFn: async () => {
    const { data, error } = await supabase.from("parameters").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
});

export const planQuery = queryOptions({
  queryKey: ["plan"],
  queryFn: async () => {
    const { data, error } = await supabase.from("point_parameters").select("*");
    if (error) throw error;
    return data;
  },
});

export const lastResultsQuery = queryOptions({
  queryKey: ["plan-last-results"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("plan_last_results");
    if (error) throw error;
    return data ?? [];
  },
});

export interface ResultsFilter {
  from: string; // ISO
  to: string; // ISO
  pointIds?: string[] | undefined;
  parameterIds?: string[] | undefined;
}

/** Paged read of v_results (Data API returns at most 1000 rows per request). */
export async function fetchResults(f: ResultsFilter): Promise<ResultRow[]> {
  const out: ResultRow[] = [];
  const page = 1000;
  for (let fromIdx = 0; ; fromIdx += page) {
    let q = supabase
      .from("v_results")
      .select("*")
      .gte("collected_at", f.from)
      .lte("collected_at", f.to)
      .order("collected_at", { ascending: true })
      .order("id", { ascending: true })
      .range(fromIdx, fromIdx + page - 1);
    if (f.pointIds?.length) q = q.in("point_id", f.pointIds);
    if (f.parameterIds?.length) q = q.in("parameter_id", f.parameterIds);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < page) break;
  }
  return out;
}

export const resultsQuery = (f: ResultsFilter) =>
  queryOptions({
    queryKey: ["results", f],
    queryFn: () => fetchResults(f),
  });

export const profilesQuery = queryOptions({
  queryKey: ["profiles"],
  queryFn: async () => {
    const [{ data: profiles, error }, { data: roles, error: e2 }] = await Promise.all([
      supabase.from("profiles").select("*").order("full_name"),
      supabase.from("user_roles").select("*"),
    ]);
    if (error) throw error;
    if (e2) throw e2;
    return (profiles ?? []).map((p) => ({
      ...p,
      roles: (roles ?? []).filter((r) => r.user_id === p.id).map((r) => r.role),
    }));
  },
});

export const ETE_NAME = "ETE do SAMAE de São Ludgero";
export const ETE_ORG = "Serviço Autônomo Municipal de Água e Esgoto – SAMAE/SL";
