---
tipo: case-publicacao
data: 2026-11-26
status: publicado-e-validado
---
# Fluxora — Publicação e evidências

Aprovação visual informada pelo usuário na Fase 04. Direção: Precisão clínica e produtividade, com superfícies discretas.

## Experiência implementada

Hierarquia de indicadores, números tabulares, linhas de referência no gráfico e painel de formulário como bottom sheet no mobile; cabeçalho e foco consistentes.

## Estado observado

- Commit de código validado: `7fffe330eadafa99bf3484461412f35d40481d50`.
- Branch de produção configurada: `main`; histórico e branch local de modernização preservados.
- URL pública testada: https://fluxora-alpha.vercel.app.
- Deployment preparado: `dpl_e8Yi6QF32ApSE2jqW7rLdbT4TM4R`.
- Smoke de produção: 5 rota(s), sem achados axe, imagens quebradas, erros HTTP da origem ou exceções de página no escopo executado.
- Reflow na primeira rota: 390, 768, 1024 e 1440 px. As quatro larguras não foram executadas em todas as rotas por esse smoke.
- Três cenários de interação: desktop normal, mobile normal e mobile com movimento reduzido; cenário de jornada composto. Testes desta fase em Chromium/Chrome. Resultados anteriores em Firefox/WebKit permanecem históricos; WebKit não equivale a Safari real.
- Métricas exploratórias sem throttling não são Core Web Vitals de campo.

## Capturas

![Fluxora — publico, 390 px](case-fase04/publico-390.png)

![Fluxora — publico, 1440 px](case-fase04/publico-1440.png)

## Execução independente

Consultar o comando do README e o script local existente. No Second Brain, também é possível usar:

```powershell
node "C:/Users/weles.AVELL_W/Documents/Second Brain/Dev/Referências/QA-Fase03/iniciar.mjs" fluxora
```

URL local: http://127.0.0.1:4303/workspace/medico . Next exige dependências e build.

## Limites e pendências

Dados e autenticação demonstrativos. Novos painéis reaproveitam o diálogo existente; não há gesto de arrastar.

Safari real, dispositivos físicos, leitores de tela, métricas reais de usuários e direitos/licenças de ativos permanecem pendentes. Os testes não certificam conformidade completa ou operação comercial real.

## Rollback

Conferir o commit anterior e o deployment anterior READY no relatório consolidado da Fase 04. Usar rollback apenas no projeto/equipe conferidos e validar novamente a URL. Reverter código com commit, sem force push. Não há garantia de rollback instantâneo onde não existia produção anterior READY.

Fonte: pedido do usuário, código e ensaios registrados em 26/11/2026; síntese do Codex. Evidências completas, vídeos e tentativas anteriores permanecem no Second Brain, no painel local da Fase 04.
