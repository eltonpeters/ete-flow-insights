import { describe, expect, it } from "vitest";
import { complianceRate, evaluateStatus } from "./compliance";
import { dischargeRule, monthlyEfficiency, removalEfficiency } from "./efficiency";
import { agendaItem, nextDue } from "./schedule";
import { buildMatcher, parseNumber, parseQualifier, planImport } from "./import";

describe("conformidade (verde/amarelo/vermelho)", () => {
  it("DBO máx 60: 50 conforme, 51 alerta (85%), 61 não conforme", () => {
    expect(evaluateStatus(50, null, 60, 85)).toBe("conforme");
    expect(evaluateStatus(51, null, 60, 85)).toBe("alerta");
    expect(evaluateStatus(61, null, 60, 85)).toBe("nao_conforme");
  });
  it("pH 5 a 9: 7 conforme, 8,5 alerta, 9,2 não conforme", () => {
    expect(evaluateStatus(7, 5, 9)).toBe("conforme");
    expect(evaluateStatus(8.5, 5, 9)).toBe("alerta");
    expect(evaluateStatus(9.2, 5, 9)).toBe("nao_conforme");
    expect(evaluateStatus(4.9, 5, 9)).toBe("nao_conforme");
  });
  it("sem limite = acompanhamento", () => {
    expect(evaluateStatus(1e6, null, null)).toBe("sem_limite");
  });
  it("taxa de conformidade ignora acompanhamento e conta alerta como conforme", () => {
    expect(complianceRate(["conforme", "alerta", "nao_conforme", "sem_limite"])).toBeCloseTo(66.67, 1);
  });
});

describe("eficiência de remoção", () => {
  it("((Entrada - Saída) / Entrada) * 100", () => {
    expect(removalEfficiency(350, 45)).toBeCloseTo(87.14, 2);
    expect(removalEfficiency(0, 10)).toBeNull();
  });
  it("média mensal de entrada e saída", () => {
    const rows = [
      { pointId: "in", parameterId: "dbo", value: 300, collectedAt: "2026-09-02T11:00:00Z" },
      { pointId: "in", parameterId: "dbo", value: 400, collectedAt: "2026-09-09T11:00:00Z" },
      { pointId: "out", parameterId: "dbo", value: 70, collectedAt: "2026-09-02T11:00:00Z" },
    ];
    const [m] = monthlyEfficiency(rows, "dbo", "in", "out");
    expect(m!.month).toBe("2026-09");
    expect(m!.efficiency).toBeCloseTo(80, 5);
  });
});

describe("regra LAO: concentração OU remoção", () => {
  it("Fósforo 4,0 mg/L ou 75%: saída 3,8 com 43% de remoção atende pela concentração", () => {
    expect(dischargeRule(43, 3.8, 4, 75)).toBe("concentracao");
  });
  it("DBO 60 mg/L ou 80%: saída 66 com 82% atende pela remoção; saída 66 com 70% não atende", () => {
    expect(dischargeRule(82, 66, 60, 80)).toBe("remocao");
    expect(dischargeRule(70, 66, 60, 80)).toBe("nao_atende");
  });
});

describe("agenda de coletas", () => {
  it("próxima data por frequência", () => {
    expect(nextDue("2026-11-10", "semanal")).toBe("2026-11-17");
    expect(nextDue("2026-10-31", "quinzenal")).toBe("2026-11-15");
    expect(nextDue("2026-01-31", "mensal")).toBe("2026-02-28");
  });
  it("hoje, atrasado e em dia", () => {
    const p = { pointId: "a", parameterId: "b", frequency: "semanal" as const };
    expect(agendaItem(p, "2026-11-10T11:00:00Z", "2026-11-17").state).toBe("hoje");
    const late = agendaItem(p, "2026-11-05T11:00:00Z", "2026-11-17");
    expect(late.state).toBe("atrasado");
    expect(late.daysLate).toBe(5);
    expect(agendaItem(p, "2026-11-16T11:00:00Z", "2026-11-17").state).toBe("em_dia");
    expect(agendaItem(p, null, "2026-11-17").state).toBe("hoje");
  });
});

describe("importação no padrão da aba Banco de Dados", () => {
  it("lê números pt-BR e qualificadores", () => {
    expect(parseNumber("0,5")).toBe(0.5);
    expect(parseNumber("<0,1")).toBe(0.1);
    expect(parseQualifier("<20", 20)).toBe("<");
    expect(parseQualifier("Acima de", 2419600)).toBe(">");
  });
  it("agrupa linhas por ponto, data e laboratório", () => {
    const mp = buildMatcher([{ id: "P1", keys: ["SAIDA", "Saída ETE"] }]);
    const mq = buildMatcher([{ id: "Q1", keys: ["DBO"] }, { id: "Q2", keys: ["pH"] }]);
    const plan = planImport(
      [
        { Local: "SAÍDA ETE", Data: "01/10/2026", Parametro: "DBO", Resultado: 45, Laboratório: "CISAM" },
        { Local: "SAÍDA ETE", Data: "01/10/2026", Parametro: "ph", Resultado: "7,4", Laboratório: "CISAM" },
        { Local: "LAGOA 9", Data: "01/10/2026", Parametro: "DBO", Resultado: 45 },
      ],
      mp,
      mq,
    );
    expect(plan.rows).toHaveLength(2);
    expect(plan.collections).toHaveLength(1);
    expect(plan.collections[0]!.day).toBe("2026-10-01");
    expect(plan.unknownPoints.get("LAGOA 9")).toBe(1);
  });
  it("LAGOA 2 e SAÍDA ETE da planilha caem no mesmo ponto (efluente tratado)", () => {
    const keys = ["SAIDA", "Efluente Tratado (Lagoa 2)", "lagoa 2", "lagoa2", "l2", "saída ete", "saida ete", "efluente tratado"];
    const mp = buildMatcher([{ id: "SAIDA", keys }]);
    const mq = buildMatcher([{ id: "Q1", keys: ["DBO"] }]);
    const plan = planImport(
      [
        { Local: "LAGOA 2", Data: "01/10/2026", Parametro: "DBO", Resultado: 45 },
        { Local: "SAÍDA ETE", Data: "02/10/2026", Parametro: "DBO", Resultado: 40 },
      ],
      mp,
      mq,
    );
    expect(plan.unknownPoints.size).toBe(0);
    expect(plan.rows.map((r) => r.pointId)).toEqual(["SAIDA", "SAIDA"]);
  });
});

describe("datas mês/ano da planilha", () => {
  it("jan/19 vira 2019-01-01 e out/2026 vira 2026-10-01", async () => {
    const { parseDate } = await import("./import");
    expect(parseDate("jan/19")).toBe("2019-01-01");
    expect(parseDate("out/2026")).toBe("2026-10-01");
  });
});
