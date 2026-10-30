# Clínica Aurora — dados sintéticos e Agenda

Registro da entrega de Agenda (Prompt 03). O módulo de pacientes evoluiu no
Prompt 04, descrito em `docs/patients-module.md`. As limitações de cadastro abaixo
correspondem à versão anterior, preservada aqui como histórico.

## Contexto da entrega

Implementação incremental de Agenda e Agendamentos e revisão global do conteúdo
operacional. O escopo executado inclui visão diária/semanal, filtros, criação,
edição, remarcação, confirmação, registro de chegada, cancelamento, histórico
administrativo e atualização das experiências na mesma aba. Não houve push,
deploy, instalação de novas bibliotecas, backend ou integração de pagamentos.

## Identidades e limites

**Clínica Aurora, profissionais, pacientes, contatos e registros são sintéticos.**
Não representam pessoas identificadas, profissionais reais habilitados ou uma
clínica real. Nomes usuais são personagens inventados, sem associação com pessoas
reais. Títulos de tratamento são parte do cenário, não prova de habilitação.

- Profissionais: Dra. Camila Nunes (Medicina), Dr. Rafael Costa (Fisioterapia),
  Dra. Beatriz Lima (Psicologia) e Dra. Marina Oliveira (Nutrição).
- Pacientes: Ana Martins, Carlos Oliveira, Juliana Costa, Pedro Almeida,
  Fernanda Ribeiro, Lucas Ferreira, Mariana Souza, Ricardo Mendes,
  Patrícia Gomes, Eduardo Rocha, Gabriela Santos e Bruno Carvalho.
- Conta `paciente@crmfluxora.com`: experiência de **Ana Martins**, ID `pat-ana`.
- Recepção: Marina Costa; financeiro: Rafael Martins. As cinco contas públicas
  e suas senhas foram preservadas.
- E-mails dos personagens usam o domínio reservado `.example`; telefones usam
  DDD `00`, não operacional. Não há envio de e-mail, telefonia ou mensagens.
- Nenhum CPF, CRM, documento de identificação, fotografia real, diagnóstico,
  prescrição, avaliação clínica ou documento de validade profissional foi criado.

O login explicita que o protótipo não deve receber dados reais. As páginas
operacionais possuem um único aviso persistente: “Ambiente de demonstração —
informações simuladas.” Cards, listas e painéis usam nomenclatura administrativa
sem repetir avisos em cada registro.

## Cenário reproduzível

A referência fixa é **29/10/2026 às 09:00, America/Sao_Paulo**. Ela aparece no aviso
global. “Hoje” significa essa data do cenário, independentemente do relógio do
navegador. O histórico inicial contém consultas de 26 a 28/10 e os próximos
compromissos vão até 30/10. O formulário aceita datas de 2026 e 2027.

As fixtures atuais têm 4 profissionais, 12 pacientes, 5 serviços, 4 salas e **42
agendamentos**. Em 29/10 existem 13 agendamentos, dos quais 8 com Camila Nunes,
1 paciente aguardando e 3 janelas disponíveis de 45 minutos na agenda da médica.

O Prompt 05 adicionou dois horários anteriores, de Psicologia e Nutrição, para
permitir explorar o ciclo completo nas quatro profissões sem encerrar horários
futuros ao cenário. Não há conteúdo clínico pré-preenchido. Os documentos e
registros acrescentados pelo usuário são exclusivamente demonstrativos; ver
`prompt-05.md`. A validação original desta página descreve a etapa da Agenda.
A semana da médica contém `[5, 6, 7, 8, 4, 0, 0]` consultas, de segunda a domingo.
Esses valores são conferidos por teste; as telas os calculam a partir dos registros.

Exemplo de vínculo: `apt-003` → `pat-ana`, `pro-camila`, `svc-retorno`, `room-01`,
29/10/2026, 09:30–10:15, Confirmada. O mesmo ID aparece na recepção, na agenda da
médica, na ficha administrativa e no portal de Ana. Não existem cópias separadas
desse compromisso por perfil.

## Regras e indicadores

- Expediente: segunda a sexta, 08:00–12:00 e 13:00–18:00. Não é permitido atravessar
  almoço/fechamento. Duração de 15 a 120 minutos, em passos de 5.
- Serviço precisa pertencer ao profissional; sala precisa ser compatível.
- Sobreposição bloqueia paciente, profissional e sala. Intervalos adjacentes são
  permitidos. Cancelamentos e faltas liberam o horário, preservando o histórico.
- Novos horários e remarcações não podem anteceder a referência do cenário.
  Situações de encerramento não são permitidas para compromissos futuros.
- Situações: Agendada, Confirmada, Aguardando, Realizada, Cancelada e Não compareceu.
  Paciente com chegada registrada não pode ser marcado como não compareceu.
  Na remarcação de alguém aguardando, escolher Agendada ou Confirmada.
- Registros encerrados e registros com recebimento não são editáveis nesta etapa.
  Cancelamento tem confirmação explícita. Não há exclusão física de histórico.
- A disponibilidade calcula janelas não sobrepostas de 45 minutos nos intervalos
  livres, a partir das 09:00 na data de referência. Não há bloqueios pessoais,
  férias, recorrência ou grade particular por profissional nesta versão.
- Indicadores diários e gráfico semanal excluem cancelamentos e faltas. A lista
  de próximos atendimentos considera horários a partir da referência, sem encerrados.
- Financeiro soma o valor do serviço de cada agendamento no mês de referência:
  recebido = registros com `financialStatus: paid`; a receber = registros abertos;
  previsto = ambos. Cancelamentos e faltas são excluídos. Não são extratos bancários,
  notas fiscais, cobranças ou processamento real de pagamentos.
- As atividades iniciais são administrativas. Novas operações acrescentam mensagens
  geradas pelo sistema e timestamp do relógio do navegador, formatado em Brasília.
  Não há campo livre para conteúdo clínico nem auditoria de segurança verificável.

## Sessão, sincronização e recuperação

`fluxora-clinic-v1` em `sessionStorage` contém versão, contador de IDs, agendamentos
e atividades. IDs das fixtures são estáveis. Novos IDs são persistidos com o registro.
O provider usa snapshot estável no servidor, valida o conteúdo persistido e
notifica as visualizações da aba após cada gravação.

Trocar de perfil preserva os registros. Recarregar a aba mantém as alterações.
Abas independentes não compartilham alterações. Como comportamento nativo do
navegador, duplicar uma aba ou abrir com `opener` pode copiar seu estado inicial de
`sessionStorage`; após isso, as cópias são independentes, sem sincronização.

Reiniciar remove os dados administrativos, redefine o perfil para visitante e restaura as
fixtures e limpa os estados associados sem remontar a árvore de navegação do Next.
O tema é uma preferência separada e permanece preservado.

JSON inválido, versão desconhecida, IDs duplicados, referências inválidas,
sobreposições e valores incompatíveis bloqueiam a escrita. A base inicial fica
visível com alerta e orientação para reiniciar. Armazenamento bloqueado ou sem
espaço não apresenta sucesso nem descarta as entradas do formulário. Há limites de
2.000 agendamentos e 5.000 atividades para a sessão de demonstração.

Tudo permanece público no cliente. Restrições de apresentação por perfil não são
RBAC, autenticação ou segurança de produção.

## Arquivos criados ou alterados nesta entrega

| Grupo | Arquivos |
|---|---|
| Dados e domínio | `src/lib/clinic/types.ts`, `fixtures.ts`, `selectors.ts`, `operations.ts`, `storage.ts` |
| Compatibilidade e perfis | `src/lib/demo-appointments.ts`, `src/lib/demo-auth.ts`, `src/lib/modules.ts` |
| Providers | `src/components/providers/clinic-data-provider.tsx`, `demo-session-provider.tsx`, `src/app/layout.tsx` |
| Agenda e fichas | `src/components/scheduling/agenda.tsx`, `appointment-form.tsx`, `appointment-panel.tsx`, `appointment-list.tsx`, `patient-details.tsx`, `patient-directory.tsx` |
| Novas rotas | `src/app/(workspace)/workspace/{recepcao,medico}/{agenda,pacientes}/page.tsx` (4 páginas) |
| Dashboards | `src/components/dashboard/role-dashboard.tsx`, `clinic-dashboard.tsx`, `doctor-appointments.tsx`, `week-chart.tsx` |
| Experiência e navegação | `src/components/layout/workspace-navigation.tsx`, `demo-notice.tsx`, `src/components/demo/experience-picker.tsx`, `src/components/auth/login-form.tsx` |
| Acessibilidade e visual | `src/components/ui/drawer.tsx`, `src/app/globals.css` |
| Testes | `tests/e2e/clinic.spec.ts`, `tests/e2e/demo.spec.ts` |
| Documentação | `README.md`, `docs/product-brief.md`, `permissions.md`, `module-architecture.md`, `stage-2-validation.md` (nota histórica), `clinic-aurora.md` |

Tokens, identidade visual, ThemeToggle, sidebar e header foram preservados.
Mudanças que já existiam no workspace não foram descartadas.

## Validação — 30/10/2026

| Comando | Resultado |
|---|---|
| `npm.cmd run lint` | Aprovado |
| `npx.cmd tsc --noEmit` | Aprovado |
| `npm.cmd run build` | Aprovado; novas rotas incluídas |
| `npm.cmd run test:e2e` | **42 aprovados**, Chromium, execução final em 25,7 s |

Os wrappers `.cmd` evitam a política de scripts do PowerShell. O Playwright roda
contra build de produção em `127.0.0.1:3100`; o servidor é encerrado ao concluir.

Cobertura: cinco logins, redirecionamentos, troca de experiências, integridade de
IDs/relações, contagens e disponibilidade, conflitos e adjacência, criação,
remarcação, confirmação, chegada, cancelamento, sincronização entre visualizações,
recarregamento, reset, isolamento entre abas, quota de escrita, schema incompatível,
filtros, dia/semana, nomes acessíveis, foco, teclado, Escape, overlay, temas e movimento
reduzido. Também há busca por textos artificiais no código e nas telas operacionais.

Dashboards foram verificados em larguras de 320, 390, 768, 1024, 1280 e 1440 px;
agenda e diretórios em 320, 390, 768, 1024 e 1440 px, sem overflow horizontal.
Capturas de desktop, agenda semanal, celular, formulário escuro, drawer e portal
foram inspecionadas. Artefatos em `test-results/`, ignorados pelo Git.

## Limitações restantes

- O texto completo de um Prompt 03 separado não foi fornecido; o escopo entregue
  é o detalhado acima e no esclarecimento desta conversa.
- Sem backend, produção, concorrência entre usuários, autenticação real, RBAC,
  auditoria de segurança, documentos clínicos, pagamentos ou comunicações externas.
- Sem criação/edição cadastral, grade individual de disponibilidade, bloqueios,
  recorrências, lembretes e integração com calendários.
- Validação automatizada em Chromium e emulação de toque/viewport; não realizada
  em aparelhos físicos, Safari, Firefox ou leitor de tela. Não é certificação WCAG.
- Permanece o aviso não bloqueante do Next sobre um `package-lock.json` externo
  em `Documents/Dev`, ignorado pelo projeto. Nenhum arquivo externo foi alterado.
