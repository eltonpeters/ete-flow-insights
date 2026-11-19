import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { EmptyState, SimpleSelect } from "@/components/app/bits";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { profilesQuery } from "@/lib/data";
import { fmtDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/usuarios")({
  head: () => ({
    meta: [
      { title: "Usuários – Análises ETE" },
      { name: "description", content: "Gestão de perfis de acesso: Administrador/Engenheiro e Operador de campo." },
      { property: "og:title", content: "Usuários – Análises ETE" },
      { property: "og:description", content: "Gestão de perfis de acesso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Usuarios,
});

function Usuarios() {
  const { isAdmin, user } = useAuth();
  const qc = useQueryClient();
  const { data: people = [], isLoading } = useQuery({ ...profilesQuery, enabled: isAdmin });

  async function setRole(userId: string, role: "admin" | "operador" | "nenhum") {
    const del = await supabase.from("user_roles").delete().eq("user_id", userId);
    if (del.error) { toast.error(del.error.message); return; }
    if (role === "nenhum") {
      toast.success("Acesso removido.");
      qc.invalidateQueries({ queryKey: profilesQuery.queryKey });
      return;
    }
    const ins = await supabase.from("user_roles").insert({ user_id: userId, role });
    if (ins.error) { toast.error(ins.error.message); return; }
    toast.success("Perfil atualizado.");
    qc.invalidateQueries({ queryKey: profilesQuery.queryKey });
  }

  if (!isAdmin) return <EmptyState title="Acesso restrito" text="Somente Administradores podem gerenciar usuários." />;
  return (
    <>
      <PageHeader title="Usuários" subtitle="Novos cadastros entram como Operador de campo. “Sem acesso” bloqueia a leitura dos dados." />
      <div className="surface overflow-x-auto">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="bg-muted/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr><th className="px-4 py-2">Nome</th><th className="px-4 py-2">E-mail</th><th className="px-4 py-2">Desde</th><th className="px-4 py-2">Perfil</th></tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">Carregando…</td></tr>}
            {people.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="px-4 py-2.5 font-medium">{p.full_name}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{p.email}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{fmtDate(p.created_at)}</td>
                <td className="px-4 py-2.5">
                  {p.id === user?.id ? (
                    <span className="font-medium">Administrador / Engenheiro (você)</span>
                  ) : (
                    <SimpleSelect
                      value={p.roles.includes("admin") ? "admin" : p.roles.includes("operador") ? "operador" : "nenhum"}
                      onChange={(v) => setRole(p.id, v as "admin" | "operador" | "nenhum")}
                      className="w-60"
                      label={`Perfil de ${p.full_name}`}
                      options={[{ value: "operador", label: "Operador de campo" }, { value: "admin", label: "Administrador / Engenheiro" }, { value: "nenhum", label: "Sem acesso" }]}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
