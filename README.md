# Ete Flow Insights

Quero desenvolver um sistema web completo e responsivo (mobile-first, para uso em tablet/celular na pista operacional e desktop no escritório) para gestão, cadastro e acompanhamento de análises laboratoriais e operacionais de uma Estação de Tratamento de Esgoto (ETE) doméstico municipal.

Estou anexando minha planilha atual de Excel para você entender os parâmetros, a estrutura histórica e o estilo dos gráficos que utilizo. Use-a como referência para modelar o banco de dados e os dashboards. Considere principalmente a aba "banco de dados" que é onde vou inserindo novos resultados de análise e mantendo o histórico.

1. Estrutura de Cadastros (Configurações)
Pontos de Amostragem / Etapas do Processo: Cadastro personalizável dos locais de coleta (ex: Esgoto Bruto/Entrada, Reator Anaeróbio/UASB, Lagoa de Aeração, Decantador Secundário, Efluente Tratado/Saída, Corpo Receptor Montante/Jusante).

Parâmetros Analíticos: Cada parâmetro deve permitir configurar:

Nome e Sigla (ex: DBO5, DQO, pH, Temperatura, Sólidos Sedimentáveis, Sólidos Suspensos Totais - SST, Nitrogênio Amoniacal, Fósforo Total, Coliformes Termotolerantes, Oxigênio Dissolvido - OD, Vazão).

Unidade de medida (mg/L, mL/L, NMP/100mL, °C, L/s, m³/dia).

Limites de Conformidade (Padrões de Lançamento / Controle): Valor Mínimo permitido, Valor Máximo permitido e Meta Operacional (baseados na Resolução CONAMA 430 ou legislação estadual específica).

Frequência de Coleta: Diária, Semanal, Quinzenal, Mensal ou Semestral, vinculada a cada ponto de amostragem.

Tipo de Análise: Interna (bancada da ETE / campo) ou Externa (laboratório terceirizado, com campo para número do laudo/anexo).

2. Fluxo Operacional e Lançamento de Análises
Agenda / Pendências de Coleta: Uma tela inicial rápida mostrando o que precisa ser coletado/analisado "Hoje" e o que está "Atrasado" com base na frequência cadastrada de cada ponto.

Formulário Rápido de Lançamento: Seleção do Ponto de Coleta, Data e Hora da coleta, Responsável técnico/operador, Condições climáticas (Sol, Nublado, Chuva — essencial para justificar diluição/vazão) e inserção em lote dos resultados daquele ponto.

Validação Visual em Tempo Real: Ao digitar o valor, o campo deve ficar verde (dentro do limite), amarelo (próximo ao limite de alerta - 85% do máximo) ou vermelho (fora do padrão / não conforme), exigindo um campo de "Observação / Ação Corretiva" caso esteja fora do padrão.

Importação de Histórico: Funcionalidade para importar dados antigos via planilha (CSV/XLSX) seguindo o padrão do arquivo anexo.

3. Dashboard Analítico e Indicadores de Eficiência
Cálculo Automático de Eficiência de Remoção (%): O sistema deve calcular automaticamente a eficiência global da ETE comparando o ponto de Entrada (Esgoto Bruto) com o ponto de Saída (Efluente Tratado) para parâmetros como DBO, DQO e SST usando a fórmula: ((Entrada - Saída) / Entrada) * 100, destacando se atende ao mínimo exigido (ex: ≥ 60% ou ≥ 80% de remoção de DBO).

Gráficos Interativos:

Gráficos de linha temporal por parâmetro com linhas tracejadas indicando os limites máximo e mínimo permitidos.

Comparativo Entrada vs. Saída e curva de eficiência de remoção ao longo dos meses.

Filtros por período (últimos 7 dias, 30 dias, trimestre, ano ou personalizado) e por ponto de coleta.

Cards de Resumo (KPIs): Taxa de conformidade geral (%), Eficiência média de remoção de DBO no mês, Total de análises realizadas e Alertas ativos.

4. Relatórios e Design
Exportação: Botão para exportar os dados filtrados em Excel/CSV e gerar um Relatório Mensal limpo em PDF pronto para impressão ou prestação de contas aos órgãos ambientais.

Identidade Visual: Interface limpa, moderna e profissional, utilizando paleta em tons de azul-petróleo/saneamento, branco e cinza claro, com excelente contraste para leitura sob luz solar em campo.

Crie toda a estrutura de banco de dados (Supabase/PostgreSQL), autenticação de usuários (perfis: Administrador/Engenheiro e Operador de Campo) e gere dados fictícios realistas de uma ETE municipal dos últimos 3 meses para que eu já possa visualizar os dashboards funcionando.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0c0334fd-74d9-498f-81eb-923f503a2276).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
