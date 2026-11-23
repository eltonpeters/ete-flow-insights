import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Droplets, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

const search = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: "Entrar – Análises ETE SAMAE" },
      { name: "description", content: "Acesso ao sistema de análises da ETE do SAMAE de São Ludgero." },
      { property: "og:title", content: "Entrar – Análises ETE SAMAE" },
      { property: "og:description", content: "Acesso ao sistema de análises da ETE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function safeRedirect(r?: string) {
  if (!r) return "/agenda";
  try {
    const u = new URL(r, window.location.origin);
    if (u.origin !== window.location.origin || u.pathname.startsWith("/auth")) return "/agenda";
    return u.pathname + u.search;
  } catch {
    return "/agenda";
  }
}

const GoogleLogo = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AuthPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: safeRedirect(redirect), replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === "SIGNED_IN" && s) navigate({ to: safeRedirect(redirect), replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate, redirect]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) toast.error(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : error.message);
  }

  async function signUp(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { toast.error("A senha precisa ter pelo menos 8 caracteres."); return; }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin + "/agenda", data: { full_name: name } },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
  }

  async function forgot() {
    if (!email) { toast.error("Digite seu e-mail para receber o link."); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) { toast.error(error.message); return; }
    toast.success("Enviamos um link para redefinir sua senha.");
  }

  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (r.error) toast.error("Não foi possível entrar com Google.");
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden bg-hero p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-foreground/15">
            <Droplets className="size-6" />
          </div>
          <div className="font-display font-bold">Análises ETE · SAMAE São Ludgero</div>
        </div>
        <div>
          <h1 className="font-display text-4xl font-extrabold leading-tight">Cada coleta registrada,<br />cada limite acompanhado.</h1>
          <p className="mt-4 max-w-md opacity-85">Esgoto bruto, reator UASB, Lagoa 1, efluente tratado (Lagoa 2) e Rio Braço do Norte em um só lugar.</p>
        </div>
        <p className="text-xs opacity-70">Serviço Autônomo Municipal de Água e Esgoto</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Droplets className="size-5" /></div>
            <div className="font-display font-bold">Análises ETE · SAMAE</div>
          </div>
          {sent ? (
            <div className="surface p-6">
              <h2 className="font-display text-xl font-bold">Confirme seu e-mail</h2>
              <p className="mt-2 text-sm text-muted-foreground">Enviamos um link de confirmação para <b>{email}</b>. Depois de confirmar, você entra como Operador de campo.</p>
              <Button variant="outline" className="mt-4 w-full" onClick={() => setSent(false)}>Voltar</Button>
            </div>
          ) : (
            <Tabs defaultValue="entrar">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="entrar">Entrar</TabsTrigger>
                <TabsTrigger value="criar">Criar conta</TabsTrigger>
              </TabsList>
              <TabsContent value="entrar">
                <form onSubmit={signIn} className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="e1">E-mail</Label>
                    <Input id="e1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="p1">Senha</Label>
                    <Input id="p1" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
                  </div>
                  <Button type="submit" className="h-11 w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Entrar</Button>
                  <button type="button" onClick={forgot} className="w-full text-center text-sm text-primary hover:underline">Esqueci minha senha</button>
                </form>
              </TabsContent>
              <TabsContent value="criar">
                <form onSubmit={signUp} className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="n2">Nome completo</Label>
                    <Input id="n2" required value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="e2">E-mail</Label>
                    <Input id="e2" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="p2">Senha (mín. 8 caracteres)</Label>
                    <Input id="p2" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
                  </div>
                  <Button type="submit" className="h-11 w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Criar conta</Button>
                  <p className="text-xs text-muted-foreground">Novas contas entram como Operador de campo. Um Administrador pode promover a Engenheiro.</p>
                </form>
              </TabsContent>
            </Tabs>
          )}
          {!sent && (
            <>
              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><div className="h-px flex-1 bg-border" />ou<div className="h-px flex-1 bg-border" /></div>
              <Button type="button" variant="google" onClick={google} className="h-11 w-full">
                <GoogleLogo /> Continuar com Google
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
