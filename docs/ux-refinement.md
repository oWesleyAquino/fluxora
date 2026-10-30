# Revisão UX/UI consolidada — 30/10/2026

Refinamento incremental posterior à auditoria. Sem novas dependências, mudanças nas cinco contas, IDs persistidos, fixtures, registros clínicos ou valores financeiros. Sem push/deploy.

## Melhorias

- Dashboard: linhas inteiras com links contextuais reais para tarefa, título, projeto/setor, prioridade, situação, prazo e chevron. Fundo neutro, separadores, hover e foco; “Abrir Minhas tarefas” usa botão secundário.
- Administração: removido o accordion; todas as 15 opções permanecem presentes, inclusive Organização na seção Funcionamento. Rota atual e correspondência mais específica definem um único `aria-current`. Mobile tem rolagem contida, com item ativo trazido à área visível depois da hidratação.
- Estados: extensão da primitiva Badge e componentes compartilhados descritos em [design-system.md](design-system.md). Uso em dashboard, projetos, tarefas/lista/Kanban/drawer, agenda, ficha, financeiro e portal.
- Conclusão de tarefa: mover, salvar ou criar na etapa Concluído exige confirmação quando houver checklist/subtarefas abertas. A confirmação informa ambas as contagens, permite cancelar e não marca itens automaticamente. A operação existente preserva o histórico da mudança.
- Financeiro: parcial e vencimento aparecem separadamente; pagamentos informados não são apresentados como quitados. Recebimentos, conciliação, pacotes e repasses usam tons semânticos com texto/ícone.
- Tabelas: IDs financeiros com apresentação compacta e ellipsis, ID completo no título e nos detalhes. Colunas de valores alinhadas à direita no desktop, saldo secundário e dinheiro em formato brasileiro. Situação tem mais espaço; badges não quebram. Tablet mantém rolagem local e celular usa os cards existentes.

## Arquivos desta rodada

| Grupo | Arquivos |
|---|---|
| Novo componente compartilhado | `src/components/ui/status.tsx` |
| Primitiva e tokens | `src/components/ui/badge.tsx`, `src/app/globals.css` |
| Dashboard/projetos | `projects/summary.tsx`, `shared.tsx`, `task-view.tsx`, `task-drawer.tsx`, `project-pages.tsx`, `project-form.tsx`, `projects.module.css` sob `src/components/` |
| Administração | `src/components/admin/admin-app.tsx`, `admin.module.css` |
| Agenda e clínica | `scheduling/appointment-list.tsx`, `appointment-panel.tsx`, `appointment-form.tsx`; `clinical/clinical-workspace.tsx` sob `src/components/` |
| Financeiro | `finance/shared.tsx`, `transactions.tsx`, `charge-list.tsx`, `packages.tsx`, `payouts.tsx`, `finance.module.css` sob `src/components/` |
| Integrações | `src/components/portal/shared.tsx`, `patients/patient-profile.tsx`, `dashboard/clinic-dashboard.tsx` |
| Verificação e documentação | `tests/e2e/ux-refinement.spec.ts`, este documento e `docs/design-system.md` |

## Evidências e ajustes encontrados

Capturas anteriores da auditoria preservadas em `docs/screenshots/ux-before/` para painel, gestão e Kanban. Capturas novas ficam em `docs/screenshots/ux-after/`, geradas pelos testes dedicados. São imagens do produto local com dados sintéticos, não resultados de uso em clínica.

A primeira execução dedicada encontrou rolagem do item ativo antes de a navegação montar: efeito passou a considerar a prontidão da sessão. A revisão visual identificou sobreposição dos alertas de prazo nas colunas de tarefas: data foi separada do badge, com redistribuição de larguras e rolagem local. O teste de foco foi ajustado para usar modalidade de teclado antes de verificar `focus-visible`.

A conferência posterior encontrou “Aguardando” apertado na agenda mobile após acrescentar ícone. A situação passou para uma linha abaixo dos dados da consulta em telas de até 640 px, com chevron acessível e verificação de texto contido no badge. No desktop a disposição em linha é preservada.

## Limites preservados

Agenda tem visões diária/semanal; visão mensal não existe e não foi inventada nesta revisão. Não foi criado um novo estado clínico persistido “em atendimento”. O prazo próximo usa uma janela demonstrativa explícita de sete dias. Confirmação de conclusão usa diálogo nativo, seguindo o padrão de confirmações já empregado no produto.

Testes usam Chromium e emulação responsiva. Revisão de imagens, contraste dos seis tons, teclado e geometria não equivalem a conformidade WCAG completa, leitor de tela, zoom óptico ou testes em aparelhos físicos/Safari/Firefox. Limitações anteriores da demonstração permanecem em `final-report.md`.

## Validação

Regressão geral: **195 testes aprovados em 4,9 minutos**, Chromium, build local de produção; inclui os 189 cenários anteriores e seis novos. Os novos verificam linha acionável e foco por teclado; navegação completa/item ativo/reload mobile; cancelamento e confirmação de conclusão com pendências preservadas; cobrança parcial vencida/ID; imagens desktop claro/mobile escuro, contenção dos badges nas células, ausência de overflow e contraste mínimo 4,5:1 dos seis tons nos fundos efetivos.

A regressão anterior também repetiu sete resoluções em ambos os temas, teclado, movimento reduzido, ampliação da fonte, cinco logins e jornadas dos módulos. Sem falhas conhecidas de fluxo nesses cenários. A revisão visual conferiu painel, cobranças, tarefas e navegação, identificando e corrigindo a sobreposição inicial.

Lint e TypeScript passaram sem erros; build gerou 259 páginas. Após os últimos ajustes de seletor de projeto, indicadores financeiros e nome acessível de consulta, **26 verificações direcionadas passaram em 54 segundos**, incluindo criação/edição de projeto, chegada/atendimento/rascunho, fluxo financeiro e os seis cenários novos.

Após o ajuste final da agenda mobile: lint, TypeScript e build aprovados novamente; **18 verificações direcionadas aprovadas em 35,3 segundos**, cobrindo agenda/pacientes/teclado em 320–1440 px, cinco destinos sem overflow, drawer/menu mobile e os seis cenários de refinamento. Dez capturas finais foram regeneradas e a agenda mobile foi reinspecionada visualmente. Nenhuma falha pendente conhecida desta rodada; sem push ou deploy.
