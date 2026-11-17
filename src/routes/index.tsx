import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, Droplets, Gauge, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Análises ETE – SAMAE São Ludgero" },
      { name: "description", content: "Agenda de coletas, lançamento de análises, conformidade e eficiência da ETE do SAMAE de São Ludgero." },
      { property: "og:title", content: "Análises ETE – SAMAE São Ludgero" },
      { property: "og:description", content: "Agenda de coletas, lançamento de análises, conformidade e eficiência da ETE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: CalendarCheck, title: "Agenda de coletas", text: "O que coletar hoje e o que está atrasado, por ponto e frequência." },
  { icon: ShieldCheck, title: "Conformidade na hora", text: "Valores verde, amarelo ou vermelho conforme a LAO e a Consema 182." },
  { icon: Gauge, title: "Eficiência da ETE", text: "Remoção de DBO, DQO, SST e fósforo calculada automaticamente." },
];

function Index() {
  return (
    <div className="min-h-screen bg-hero text-primary-foreground">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-8">
        <header className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-foreground/15">
            <Droplets className="size-6" />
          </div>
          <div className="leading-tight">
            <div className="font-display font-bold">Análises ETE</div>
            <div className="text-sm opacity-80">SAMAE São Ludgero</div>
          </div>
        </header>
        <main className="flex flex-1 flex-col justify-center py-16">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-80">Estação de Tratamento de Esgoto</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] sm:text-6xl">
            Controle analítico da ETE, da pista ao relatório.
          </h1>
          <p className="mt-6 max-w-xl text-lg opacity-90">
            Registre coletas no celular, acompanhe limites de lançamento e gere o relatório mensal para o órgão ambiental.
          </p>
          <div className="mt-10">
            <Button asChild size="lg" variant="secondary" className="h-12 px-6 text-base">
              <Link to="/agenda">
                Acessar o sistema <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="mt-16 grid gap-4 sm:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 p-5">
                <f.icon className="size-6" />
                <h2 className="mt-3 font-display text-lg font-semibold">{f.title}</h2>
                <p className="mt-1 text-sm opacity-85">{f.text}</p>
              </div>
            ))}
          </div>
        </main>
        <footer className="text-xs opacity-70">Serviço Autônomo Municipal de Água e Esgoto – São Ludgero/SC</footer>
      </div>
    </div>
  );
}
