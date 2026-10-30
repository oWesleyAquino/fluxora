# Projetos, Tarefas, Kanban e Rotinas — Prompt 08

## Estrutura e rotas

O módulo usa o segmento `projetos` já reservado, com a mesma implementação para os três workspaces:

- `/workspace/medico/projetos`
- `/workspace/recepcao/projetos`
- `/workspace/financeiro/projetos`

Subrotas: raiz (visão geral), `/lista` (projetos), `/novo`, `/project-[id]`, `/project-[id]/editar`, `/tarefas`, `/minhas-tarefas`, `/rotinas`. O padrão de IDs das fixtures inclui `project-centro`, `project-finance`, `project-service` e `project-infra`; novos IDs usam o contador compartilhado. Tarefas abrem em drawer, preservando o contexto; `?tarefa=task-[id]` permite acesso contextual a partir dos dashboards. Segmentos inválidos retornam 404; IDs indisponíveis apresentam orientação sem revelar o projeto.

Projeto administrativo, tarefa, subtarefa, checklist, marco e rotina possuem estruturas distintas. Nenhuma operação modifica atendimento clínico, prontuário, plano de cuidado, documento clínico ou cobrança. Não há relação automática entre concluir tarefa e concluir atendimento.

## Dados e persistência

O schema compartilhado evoluiu de v5 para **v6**, acrescentando `ClinicData.work`. A chave `fluxora-clinic-v1` permanece. A migração preserva pacientes, consultas, atendimentos, documentos, financeiro e portal e acrescenta as fixtures administrativas. Migrações anteriores continuam encadeadas. Falhas de quota/schema impedem sucesso falso; entradas de formulário permanecem disponíveis.

A base traz os quatro projetos solicitados, 16 tarefas, marcos/checklists/subtarefas, um comentário inicial e duas rotinas. Contagens, prazos e progresso são derivados da mesma base. O progresso de projeto é tarefas concluídas / tarefas não arquivadas; sem tarefas, apresenta 0%. Checklists, subtarefas e marcos têm indicadores separados.

Os colaboradores são projeções das identidades existentes: quatro profissionais de `clinic/fixtures.ts` e as contas de Marina Costa (recepção) e Rafael Martins (financeiro) de `demo-auth.ts`. Não foram criadas contas, senhas ou uma base paralela de usuários. Referências de conta usam `account-reception` e `account-finance`; profissionais mantêm seus IDs `pro-*`.

Trocar perfil preserva alterações na aba. Recarregar preserva registros e ordem. Abas independentes mantêm isolamento da arquitetura anterior. Reiniciar restaura o cenário completo, incluindo projetos, rotinas, comentários e anexos. O tema continua separado.

## Permissões demonstrativas

| Perfil | Consulta e operações |
|---|---|
| Camila / médica proprietária | Gestão administrativa de todos os projetos; criação, equipe, atribuição e acompanhamento |
| Gestor de projeto | Gestão daquele projeto, tarefas, etapas, anexos e rotinas; transferência de gestor somente pela administradora |
| Recepção | Projetos compartilhados por setor/participação; cria tarefas para si no próprio setor, atualiza tarefas próprias/autorizadas e executa rotinas atribuídas |
| Financeiro | Projetos financeiros compartilhados ou sob sua gestão; tarefas próprias, gestão do projeto financeiro e rotinas autorizadas |
| Outros profissionais em `/demo` | Projetos compartilhados/atribuídos; edição de tarefas próprias ou com participação, sem ampliar permissões clínicas |
| Paciente / visitante sem escolher colaborador | Sem acesso ao módulo; orientação para selecionar experiência autorizada |

Operações puras validam o ator, o projeto, a tarefa e a versão atual. A interface também desabilita ações não autorizadas. Atribuição exige compartilhamento do projeto com o responsável/participantes. Remover compartilhamento que deixaria responsáveis de tarefas sem acesso é bloqueado até reatribuir o trabalho. Nada disso representa autenticação, RBAC de produção ou barreira de segurança: todos os dados são sintéticos e públicos no cliente.

## Funcionalidades

- Visão geral com projetos ativos/concluídos, tarefas pendentes/atrasadas, próximos sete dias, projetos que exigem atenção, progresso e distribuição por responsável. Cards/links levam aos registros e filtros correspondentes.
- Projetos com nome, descrição, categoria, unidade, setor, gestor, participantes, compartilhamento por setor, início, prazo, prioridade, situação, marcos, tarefas, anexos e histórico. Filtros por situação/setor/categoria, busca e ordenação.
- Kanban com cinco situações semânticas estáveis. Nomes e ordem das colunas são personalizáveis na edição de projeto; não há criação/remoção de situações, preservando a interpretação dos indicadores.
- HTML drag-and-drop nativo, sem dependência adicional: soltar sobre card insere antes; soltar sobre coluna envia ao final. Seletores de situação e posição oferecem alternativa por teclado/toque e usam a mesma operação com histórico e feedback anunciado.
- Lista com oito colunas, larguras explícitas, rolagem local em desktop/tablet e cards no celular. Filtros por pessoa, prioridade, situação e prazo; busca, ordenação e agrupamento por período/situação/pessoa/projeto. Lista e Kanban usam os mesmos registros.
- Minhas tarefas inclui atribuições individuais, participação e responsabilidade do setor, priorizando prazos. Colunas/status permitem consultar atividades em andamento e revisão. Dashboards de médico, recepção e financeiro mostram um resumo próprio com acesso contextual.
- Drawer com descrição em parágrafos e prévia segura (sem HTML executável), responsável, participantes, setor, prazo, prioridade, situação, checklist/subtarefas, comentários, anexos e eventos. Edição com aviso de alterações não salvas, confirmação de descarte, Escape, foco e bloqueio de ações incompatíveis com rascunhos pendentes.
- Checklists, subtarefas e marcos permitem criar, editar, concluir, reordenar por botões e remover mediante confirmação. Subtarefas permitem responsável próprio. Arquivamento de tarefa é confirmado e preserva histórico; não existe exclusão física de tarefas/projetos.
- Comentários internos com autor, instante da ação e vínculo. Eventos registram criação, atribuição, prioridade, prazo, situação, checklist, subtarefas, comentários, anexos e ordem. São históricos locais, sem garantia de auditoria inviolável.
- Anexos de texto `.txt`, até 20 KB/10.000 caracteres, exigem confirmação de conteúdo exclusivamente sintético. Prévia e download incluem identificação fictícia e ausência de validade clínica/fiscal/profissional. Sem arquivos clínicos, upload externo ou serviços de armazenamento.
- Rotinas diárias, semanais e mensais: criação/edição/pausa, responsável ou setor, projeto, início e próxima execução. Uma ação explícita gera uma ocorrência elegível e avança a data. Chave lógica rotina+data impede duplicação; arquivar a tarefa não libera nova geração daquela ocorrência. Mensais preservam o dia original, limitado ao último dia do mês.

## Arquivos criados

- `src/lib/projects/{types,permissions,seed,validation,operations}.ts`
- `src/components/projects/{shared,editors,task-drawer,task-view,project-form,project-pages,routines,projects-app,project-route,summary}.tsx`
- `src/components/projects/projects.module.css`
- `src/app/(workspace)/workspace/{medico,recepcao,financeiro}/projetos/[[...segments]]/page.tsx`
- `tests/e2e/projects.spec.ts`
- `docs/projects-module.md`

## Arquivos integrados/alterados

- `src/lib/clinic/{types,fixtures,operations}.ts`: domínio administrativo e validação v6, sem alterar registros clínicos.
- `src/components/providers/clinic-data-provider.tsx`: migração e mutações compartilhadas.
- `src/lib/modules.ts`: módulo habilitado para os três perfis colaboradores.
- `src/components/dashboard/clinic-dashboard.tsx` e `src/components/finance/finance-app.tsx`: resumos por perfil.
- `tests/e2e/clinical.spec.ts`: versão esperada da migração v6; `tests/e2e/demo.spec.ts`: novo destino disponível na sidebar.
- `README.md`, `docs/module-architecture.md`, `docs/product-brief.md` e `docs/permissions.md`: escopo e regras atualizados.

## Limites e próximos passos

O relógio de negócio permanece em 29/10/2026 às 09:00, explicitado pelo aviso global; históricos de interação usam o instante da ação. Não há execução de rotinas em segundo plano, servidor, notificações externas ou sincronização concorrente entre pessoas. Revisões evitam sobrescrita por comandos obsoletos na sessão. Há limites de 100 projetos, 2.000 tarefas, 200 rotinas, 5.000 comentários, 10.000 eventos, 50 itens por checklist/subtarefas/marcos e 20 anexos por registro.

Não há editor rico de HTML, dependências entre tarefas, cronograma/Gantt, temporizador, automação externa ou mudança livre do significado das cinco situações. Esses recursos não são simulados como existentes. Projeto concluído exige resolver tarefas pendentes; arquivado/concluído fica fechado para alterações de tarefas e geração de rotina, com possibilidade de revisão administrativa da situação.

Próximos passos: validar com gestores e colaboradores; ampliar auditoria de contraste/leitor de tela, navegadores e dispositivos físicos; estudar disponibilidade de equipe, dependências e políticas de revisão. Antes de uso real, projetar autorização no servidor, backend, concorrência transacional, retenção e governança de anexos. Sem push, publicação ou instalação de dependências nesta etapa.

## Validação

Resultados finais abaixo, após a execução. Testes automatizados de Chromium e emulação responsiva não equivalem a certificação WCAG 2.2 AA ou validação em dispositivos físicos.

Revisão aplicada: nomes acessíveis para seletores, confirmação de descarte/arquivamento, rascunhos de comentário/anexo protegidos contra gravações incompatíveis, foco restaurado após mover por seletor e indicadores com tokens de cor. A sidebar anterior foi atualizada nos testes para incluir o novo destino, e a migração clínica passou a esperar schema v6. As alterações anteriores já existentes no workspace foram preservadas.

### Resultado final — 30/10/2026

| Comando executado | Resultado |
|---|---|
| `npm.cmd run lint` | Aprovado, sem erros ou avisos ESLint |
| `npx.cmd tsc --noEmit` | Aprovado |
| `npm.cmd run build` | Aprovado; 216 páginas geradas |
| `npm.cmd run test:e2e` | **145 aprovados em 1,4 minuto**, Chromium, build de produção |

Os wrappers `.cmd` executam os comandos solicitados no PowerShell. A suíte dedicada passou inicialmente com 13 cenários e foi ampliada para 16 na execução geral final. Foram exercitados: cinco logins, criação/edição de projeto, etapas/marcos, tarefa/atribuição/prioridade, drag-and-drop real, movimentação e reordenação por seletor, checklist/subtarefa/comentário/histórico, anexos/arquivamento, Minhas tarefas/filtros, recorrência sem duplicação após reload, migração v5→v6 preservando módulos, alternância de perfis, restrição do paciente/profissional, descarte de edição, quota, reset, foco, temas e viewports de 320/390/768/1440 px. A suíte anterior também verificou os módulos clínicos, administrativos, financeiros e portal.

Capturas representativas de desktop claro e mobile escuro foram inspecionadas; capturas adicionais de ambos os temas estão em `test-results/projects-*.png` (ignoradas pelo Git). O aviso de lockfile externo ignorado pelo Next permaneceu não bloqueante. Nenhum arquivo externo, login ou dependência foi alterado; não houve push nem publicação.
