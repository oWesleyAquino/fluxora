# Prompt 05 — Pacientes, Atendimento e Prontuário

## Parte 1 — diagnóstico e correção da listagem

A investigação comparou o componente, CSS global, CSS compilado, estilos
computados e capturas reais do build de produção. Não havia outra tabela
operacional com o mesmo problema. As classes existentes estavam presentes no
CSS compilado; não foi encontrado posicionamento absoluto global sobrepondo
as células. A captura citada no pedido não estava anexada a esta sessão: não é
possível atribuir um defeito específico à imagem não disponível.

O problema reproduzido foi compressão excessiva: em 768 px, a sidebar de 248 px
e os espaçamentos deixam cerca de 460 px para o conteúdo. A tabela automática
tentava encaixar todas as colunas nessa largura. Contatos, IDs e datas quebravam
em várias linhas, tornando a leitura ruim mesmo sem overflow da página.

Correção:

- Tabela semântica reutilizável com seis colunas: Paciente, Contato, Cadastro,
  Agenda, Situação e Ações. ID abaixo do nome; contato em duas linhas; datas
  tabulares; divisores, badges, padding de 18 × 16 px, hover e foco visível.
- Colunas preservam largura legível; no tablet a rolagem fica contida na tabela,
  com indicação textual. A página não ganha rolagem horizontal.
- Até 640 px, a mesma estrutura semântica se apresenta como cards, sem duplicar
  os registros ou criar duas navegações concorrentes.
- Filtros em grid conforme o espaço do conteúdo, rótulos separados, controles
  de 44 px, busca prioritária e botão Limpar filtros condicionado a alterações.
- Paginação com intervalo/total, botões Anterior/Próxima, estado desabilitado e
  reinício de página ao filtrar ou ordenar.
- CSS Modules isolam os estilos. A regra Turbopack existente para Tailwind foi
  limitada para não transformar `.module.css` como CSS global; o processamento
  nativo de módulos fica responsável pelos estilos locais.

Foram executados 12 testes dedicados de layout: 1920 × 1080, 1440 × 900,
1280 × 800, 768 × 1024, 390 × 844 e 375 × 812, nos temas claro e escuro.
Os testes verificam geometria das células/filtros, ausência de overflow da página,
largura legível no desktop/tablet e foco por teclado. Capturas complementam as
asserções; não se considerou o build suficiente para validar o defeito visual.

Arquivos desta correção:

- `src/components/patients/patient-list.tsx`
- `src/components/patients/patient-list.module.css` (novo)
- `src/components/ui/data-table.tsx` (novo)
- `src/components/ui/data-table.module.css` (novo)
- `src/app/globals.css`
- `next.config.ts`
- `tests/e2e/patient-layout.spec.ts` (novo)

## Parte 2 — fluxo implementado

`Agenda → Atendimento → Registro → Ficha → Documentos liberados no portal`.
Os mesmos IDs de paciente, profissional e agendamento são usados em todas as
telas. Nenhuma cópia de paciente é criada ao iniciar um atendimento.

- A agenda abre o atendimento vinculado. A fila oferece busca e filtros para
  registros pendentes, rascunhos e finalizados; Prontuários mostra apenas registros.
- Iniciar cria um único rascunho por agendamento. Salvar mantém uma revisão
  completa e permite retomar pela fila ou depois de recarregar a página.
- Alterações ainda não salvas têm indicador e aviso ao navegar/recarregar.
- Revisar apresenta os campos num drawer acessível. Finalizar exige todos os
  campos, bloqueia edição direta e atualiza o agendamento para Realizada na
  mesma gravação de sessão. Finalização não equivale a assinatura.
- Registros finalizados aceitam retificação com motivo e texto. O conteúdo
  original e as revisões anteriores são preservados; não há exclusão de histórico.
- A ficha e o atendimento mostram histórico cronológico somente do vínculo
  profissional autorizado na experiência.
- Agendamentos com registro não podem trocar paciente, profissional, serviço,
  sala ou horário; isso impede desvincular um registro já iniciado. Cancelamento
  ou falta administrativos preservam o rascunho para consulta e bloqueiam escrita.

### Modelos por profissão

| Modelo | Campos |
|---|---|
| Medicina | Motivo da consulta; História clínica; Exame físico; Avaliação e hipóteses diagnósticas; Conduta e orientações; Acompanhamento |
| Psicologia | Contexto do atendimento; Registro técnico da sessão; Observações profissionais; Intervenções realizadas; Planejamento do acompanhamento |
| Fisioterapia | Queixa funcional; Avaliação funcional; Objetivos terapêuticos; Intervenções realizadas; Resposta ao atendimento; Plano de continuidade |
| Nutrição | Motivo do atendimento; Avaliação nutricional; Histórico alimentar; Objetivos de acompanhamento; Orientações e plano; Retorno |

Não há preenchimento de diagnósticos, condutas ou medicamentos, cálculos clínicos,
conteúdo clínico inicial ou sugestão automática. Os quatro modelos são somente
estruturas de demonstração, não instrumentos clínicos validados.

### Documentos e portal

Categorias: orientações de acompanhamento, solicitações demonstrativas, anexos
de texto sintético e estrutura de prescrição demonstrativa (somente Medicina).
O usuário informa o conteúdo; o sistema não cria medicamentos, doses ou condutas.
Anexos locais são `.txt` de até 20 KB e 10.000 caracteres. O texto é renderizado
como texto, nunca como HTML. Outros formatos não estão implementados.

Preparar documento → visualizar e concluir revisão → disponibilizar ao paciente.
Cada ação é explícita. O conteúdo do documento é preservado, seu histórico de
eventos é consultável e a disponibilização pode ser retirada. A prévia traz
identificação de documento fictício, sem assinatura ou validade clínica.

O portal fixa a identidade em Ana Martins, independentemente de parâmetros da
URL. Somente documentos de Ana revisados e disponibilizados aparecem; notas
internas e registros técnicos, inclusive de Psicologia, não são transmitidos à
apresentação do portal. O módulo geral de Documentos segue planejado; os
documentos desta etapa são geridos no contexto do atendimento/ficha/portal.

### Permissões demonstrativas

| Contexto | Acesso clínico apresentado |
|---|---|
| Login direto da médica proprietária | Apenas registros de Camila Nunes; ser proprietária não amplia o vínculo |
| Exploração selecionada em `/demo` | Uma experiência profissional sintética por vez; seleção explícita entre os quatro profissionais, sem visão clínica irrestrita |
| Recepção | Cadastros e agenda administrativos; sem leitura/escrita clínica mesmo por URL direta |
| Financeiro | Identificação/valores necessários à cobrança; sem leitura/escrita clínica |
| Paciente | Documentos próprios explicitamente liberados; sem notas internas ou registros de outras pessoas |

A experiência escolhida em `/demo` preserva a possibilidade de explorar as quatro
profissões com as mesmas cinco contas. Entrar diretamente pela conta médica
encerra a exploração. A seleção profissional acompanha agenda, dashboard, ficha
e prontuário. A sidebar identifica o profissional dessa experiência.

Todo o dataset está no navegador, as contas são públicas e as rotas são públicas.
Estas regras são simulação de UX, não autenticação, RBAC ou confidencialidade.

### Persistência e consistência

Schema v3, mantendo a chave histórica `fluxora-clinic-v1`. Sessões v1/v2 são
migradas sem perder alterações administrativas; começam sem registros clínicos.
Todos os relacionamentos e schemas são verificados antes do consumo. Dados
incompatíveis bloqueiam escrita e permitem reinício explícito.

Rascunhos/finalizações usam número de revisão para rejeitar gravação obsoleta.
Falhas de quota preservam entradas e não informam sucesso. Reiniciar remove
registros, documentos, contexto profissional e cadastros alterados da aba.
Não há estado mutável de pacientes no servidor, backend ou sincronização entre abas.

As fixtures atuais têm 42 agendamentos. Foram acrescentados somente dois
horários anteriores, de Psicologia e Nutrição, para permitir explorar o ciclo
completo sem finalizar um horário futuro. Pacientes/profissionais são os mesmos.
O cenário continua fixo em 29/10/2026, 09:00: horários posteriores podem ter um
rascunho preparado no mesmo dia, mas não podem ser finalizados antecipadamente.

### Arquivos novos da área clínica

- `src/lib/clinic/clinical.ts`
- `src/components/clinical/clinical-workspace.tsx`
- `src/components/clinical/encounter-editor.tsx`
- `src/components/clinical/clinical-history.tsx`
- `src/components/clinical/clinical-documents.tsx`
- `src/components/clinical/clinical.module.css`
- `src/app/(workspace)/workspace/medico/atendimentos/page.tsx`
- `src/app/(workspace)/workspace/medico/atendimentos/[appointmentId]/page.tsx`
- `src/app/(workspace)/workspace/medico/prontuarios/page.tsx`
- `src/app/portal/paciente/documentos/page.tsx`
- `tests/e2e/clinical.spec.ts`
- `docs/prompt-05.md`

### Arquivos existentes integrados/atualizados

- `src/lib/clinic/types.ts`, `fixtures.ts`, `operations.ts`, `storage.ts`
- `src/lib/modules.ts`
- `src/components/providers/clinic-data-provider.tsx`, `demo-session-provider.tsx`
- `src/components/demo/experience-picker.tsx`
- `src/components/scheduling/agenda.tsx`, `appointment-panel.tsx`, `patient-details.tsx`
- `src/components/patients/patient-profile.tsx`, `patient-list.tsx`
- `src/components/dashboard/clinic-dashboard.tsx`, `doctor-appointments.tsx`, `week-chart.tsx`
- `src/components/layout/workspace-navigation.tsx`, `portal-shell.tsx`
- `tests/e2e/demo.spec.ts`, `patients.spec.ts`
- `README.md`, `docs/product-brief.md`, `permissions.md`, `module-architecture.md`,
  `patients-module.md`, `clinic-aurora.md`

Não foram instaladas dependências, alteradas contas/senhas ou removidas operações
anteriores. Os testes antigos de navegação/foco foram atualizados para incluir
os dois módulos e a nova ação do drawer.

## Verificação final

Execução final em 30/10/2026, no Windows, com Node/npm locais:

| Verificação | Resultado |
|---|---|
| `npm.cmd run lint` | Aprovado, sem erros ou warnings do ESLint |
| `npx.cmd tsc --noEmit` | Aprovado, sem erros |
| `npm.cmd run build` | Aprovado, 129 páginas geradas |
| `npm.cmd run test:e2e` | **89 aprovados em 45,0 s**, Chromium local, build de produção |

Os comandos `.cmd` executam os mesmos scripts solicitados; evitam a política
local que bloqueia scripts PowerShell `.ps1`. O build/start manteve o aviso não
bloqueante de um `package-lock.json` externo, em `Documents/Dev`, ignorado pelo
Next.js. Esse arquivo externo não foi alterado.

A suíte inclui 58 cenários anteriores, 12 verificações dedicadas de layout da
listagem e 19 cenários clínicos. Foram efetivamente exercitados: cinco logins e
redirecionamentos, troca de experiências, sidebar, temas/hidratação, cadastro,
busca/filtros/paginação/duplicidade, ficha, agendamento, quatro formulários
clínicos, salvamento/retomada, finalização, retificação, histórico, bloqueios de
vínculo/perfil, anexos `.txt`, documentos sem validade, revisão/liberação/retirada
no portal, falha de quota, migração v1/v2, isolamento e restauração.

A listagem passou nos seis tamanhos solicitados em ambos os temas. O editor e
drawer clínico passaram em 1440, 768, 390 e 375 px, nos dois temas. As suítes
anteriores também cobrem 320 px, menu mobile, foco, Tab/Shift+Tab, Escape, overlay
e movimento reduzido. Não foram registrados erros de console, execução ou
hidratação nos cenários com monitoramento automático.

Capturas em `test-results/patient-layout-*.png`, `patient-card-*.png` e
`clinical-*.png`; métricas geométricas anexadas aos resultados do Playwright.
Foram inspecionadas visualmente capturas representativas da tabela em desktop,
rolagem de tablet, card mobile e editor claro/escuro. Esses artefatos locais são
ignorados pelo Git e recriados pelos testes.

## Limites e próximos passos

- Não há assinatura eletrônica, prescrição válida, prontuário de produção,
  backend, armazenamento seguro de arquivos, PDF, pagamento ou envio externo.
- O histórico é demonstrativo, sem prova de autoria ou auditoria inviolável.
- WCAG 2.2 AA é referência; testes de teclado/geometria não equivalem a uma
  auditoria completa com tecnologias assistivas.
- Testes de navegador usam Chromium local, sem equivalência automática a Safari,
  Firefox, dispositivos físicos ou avaliação por profissionais de saúde.
- Próxima evolução: validar tarefas com usuários, disponibilidade individual,
  bloqueios/ausências e prevenção de alterações concorrentes na Agenda. Antes de
  qualquer uso real, projetar autenticação e autorização no servidor, isolamento
  por organização, vínculo/finalidade, auditoria e governança clínica/documental.
- Nenhum push, commit ou deploy realizado.
