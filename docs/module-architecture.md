# Arquitetura dos módulos do Fluxora

## Disponível na demonstração

| Experiência | Rotas | Operações |
|---|---|---|
| Recepção | `/workspace/recepcao`, `/workspace/recepcao/agenda`, `/workspace/recepcao/pacientes` | Agenda e gestão de pacientes: listagem, `/novo`, `/[patientId]`, `/[patientId]/editar`; cadastro, edição e agendamento a partir da ficha |
| Médica | `/workspace/medico`, `/workspace/medico/agenda`, `/workspace/medico/pacientes`, `/workspace/medico/atendimentos`, `/workspace/medico/prontuarios` | Cadastro administrativo, agenda própria para consulta e registros clínicos demonstrativos limitados ao vínculo profissional |
| Financeiro | `/workspace/financeiro`, `/workspace/financeiro/pacientes`, `/workspace/financeiro/pacientes/[patientId]` | Identificação, contatos para cobrança e valores vinculados, sem edição ou dados clínicos |
| Paciente | `/portal/paciente`, `/portal/paciente/cadastro`, `/portal/paciente/documentos` | Ficha própria de Ana Martins, consultas, solicitações de contatos e documentos próprios explicitamente disponibilizados |
| Visitante | `/login`, `/demo` | Contas públicas, troca de perspectiva e isolamento da sessão por aba |

O Prompt 06 acrescenta `/financeiro` sob os três workspaces e o portal. Subrotas
organizam cobranças, recebimentos, conciliação, pacotes, repasses e relatórios.
Financeiro/gestão têm operações administrativas, recepção possui projeção
restrita e o portal fixa Ana Martins. Profissionais em exploração consultam seus
próprios repasses. Convenções e regras completas em `finance-module.md`.

`src/lib/modules.ts` centraliza identificadores, segmentos e estados. Agenda e
Pacientes estão disponíveis para os perfis indicados, com projeções e ações
específicas por experiência. O registro define visibilidade
de UX, não autorização. O shell resolve subrotas pelo prefixo da experiência.

## Dados e componentes

- `lib/clinic/types.ts`: contratos administrativos tipados.
- `lib/clinic/fixtures.ts`: única base inicial de Clínica Aurora, diretórios e registros.
- `lib/clinic/selectors.ts`: vínculos, datas com fuso explícito, ordenação, situações e janelas disponíveis.
- `lib/clinic/operations.ts`: validações e mutações puras; não altera as fixtures.
- `lib/clinic/patients.ts`: schema Zod, validação, duplicidade, idade, caminhos e política de apresentação de pacientes.
- `lib/clinic/clinical.ts`: modelos por profissão, regras de vínculo, mutações puras e validação dos registros/revisões/documentos; finalização e atualização do agendamento na mesma gravação.
- `components/clinical/`: fila por profissional, editor, histórico cronológico e documentos com prévia, revisão e disponibilização separadas.
- `lib/finance/`: tipos, importação inicial explícita de saldos, seletores, schemas e mutações administrativas puras; valores inteiros em centavos.
- `components/finance/`: dashboard, central de cobranças, revisão/emissão, pagamentos/recibos, conciliação, pacotes, repasses e relatórios; adaptadores de rota reaproveitados por perfil.
- `components/ui/data-table.tsx`: tabela semântica, rolagem local em tablet e cards responsivos no smartphone; estilos locais em CSS Modules.
- `lib/clinic/storage.ts`: chave versionada e reinício explícito dos dados da aba.
- `components/providers/clinic-data-provider.tsx`: hidratação por `useSyncExternalStore`, validação dos dados persistidos, gravação e atualização das visualizações da aba.
- `components/providers/demo-session-provider.tsx`: perfil demonstrativo e reset compartilhado. Trocar de perfil preserva os dados; reiniciar restaura a base.
- `components/scheduling/`: agenda, formulário, lista e painel de agendamento, diretório e ficha administrativa reutilizáveis.
- `components/patients/`: tabela semântica com paginação, formulário React Hook Form/Zod, ficha em abas e integração de rotas. O diretório anterior reexporta a nova listagem, sem duplicar URLs.
- `components/ui/toast.tsx`: confirmações acessíveis que sobrevivem à navegação.
- `components/dashboard/`: composição dos resumos; indicadores e gráfico leem a mesma base.
- `components/ui/drawer.tsx`: modal nativo, foco inicial, ciclo de teclado, Escape, overlay e restauração do foco.

Páginas e metadata continuam como Server Components. Somente os componentes que
consomem estado da sessão ou interações são Client Components. O snapshot do
servidor usa as mesmas fixtures da primeira renderização do cliente; o conteúdo
persistido é reconciliado depois, sem depender de datas variáveis durante a hidratação.
Não existe estado mutável compartilhado entre requisições no servidor.

## Módulos ainda planejados

Estes destinos são convenções reservadas, sem páginas nem links ativos. O módulo
só deve ser habilitado quando houver um fluxo utilizável, estados honestos e testes.

| Módulo | Destinos futuros | Limites |
|---|---|---|

| Documentos | `/workspace/{medico,recepcao,financeiro}/documentos` | Separação por finalidade e contexto |

## Próxima evolução

1. Validar o fluxo de agenda com pessoas usuárias, especialmente filtros e remarcação no celular.
2. Validar com usuários os horários e bloqueios implementados no Prompt 09; evoluir recursos móveis compartilhados.
3. Evoluir revisão de duplicidades, reconciliação de edições concorrentes e workflow de documentos administrativos sem misturar cadastro e conteúdo clínico.
4. Antes de persistência real: projetar autenticação, autorização no servidor, isolamento por organização, concorrência transacional, auditoria, retenção e recuperação de falhas.

A implementação atual é um protótipo local com personagens sintéticos. Nenhuma
rota pública, contexto React ou filtro da interface representa segurança de produção.

## Portal ampliado — Prompt 07

A base `/portal/paciente` agora inclui `/consultas`, `/consultas/[id]`, `/agendar`, `/documentos/[id]` e `/notificacoes`, preservando `/cadastro`, `/documentos` e `/financeiro`. Solicitações são registros da agenda compartilhada; documentos continuam sujeitos à liberação explícita. Detalhes em `patient-portal.md`.

## Projetos e tarefas — Prompt 08

O destino de Projetos anteriormente reservado passa a disponível em `/workspace/{medico,recepcao,financeiro}/projetos`. A rota optional catch-all valida segmentos e reutiliza `ProjectRoute`/`ProjectsApp` por perfil. Estado em `ClinicData.work`, schema v6, mesmo provider, chave e contador da demonstração. Projetos, tarefas, subtarefas/checklists, comentários, eventos, anexos e rotinas são administrativos e não possuem mutações clínicas. Detalhes em `projects-module.md`.


## Consolidação administrativa — Prompt 09

Equipe e Configurações deixam de ser destinos reservados. `ClinicData.admin` (schema v7) centraliza organização, unidades, salas, pessoas, setores, especialidades, serviços, disponibilidade, contas, permissões, preferências e eventos. Catálogos de execução são derivados dessa base. Horários e bloqueios substituem a limitação anterior de expediente fixo, preservando os registros existentes. Detalhes em [admin-module.md](admin-module.md).
