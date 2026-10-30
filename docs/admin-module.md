# Gestão administrativa — Prompt 09

## Entrega e rotas

Gestão em `/workspace/medico/gestao`; equipe em `/workspace/medico/equipe` e profissionais em `/workspace/medico/equipe/profissionais`. Configurações usam `/workspace/{medico,recepcao,financeiro}/configuracoes/[[...segments]]`: organização, unidades, salas, setores, especialidades, serviços, horários, disponibilidade, usuários, permissões e atividades. A raiz contém preferências individuais. Paciente usa `/portal/paciente/configuracoes`.

A navegação contextual agrupa os cadastros sem multiplicar itens da sidebar. As áreas administrativas exigem a médica proprietária do cenário; os demais perfis podem editar suas próprias preferências.

## Arquitetura e arquivos

- `src/lib/admin/`: tipos, seed, catálogo derivado, validação, permissões, disponibilidade e operações administrativas.
- `src/components/admin/`: painel, cadastros, formulários, matriz, preferências, atividades e estilos responsivos.
- `src/components/providers/clinic-catalog.ts`: catálogo compartilhado derivado de `ClinicData.admin`.
- `src/components/providers/clinic-data-provider.tsx` e `src/lib/clinic/`: migração, persistência e operações integradas.
- Agenda, Portal, Financeiro, Projetos, documentos e shell consomem o mesmo catálogo; `tests/e2e/admin.spec.ts` verifica o módulo.

Schema v7 migra a sessão v6 sem substituir registros anteriores. Mantém a mesma chave de sessionStorage e IDs originais. Colaboradores e profissionais são a mesma base de pessoas, com atributos assistenciais quando aplicáveis. Contas de acesso são vínculos distintos. Restauração global repõe os dados sintéticos. Cada aba tem sua sessão; alternar perfis na demonstração preserva o cenário compartilhado dessa aba.

## Funcionalidades

Painel com contagens calculadas, projetos e tarefas, financeiro autorizado, alertas e consultas afetadas por mudanças. Ocupação é nominal sobre o expediente configurado, sem descontar todos os bloqueios.

CRUD demonstrativo de unidades, salas, colaboradores, profissionais, setores, especialidades, serviços, bloqueios e metadados de usuários. Organização permite contato sintético, endereço, exibição, logotipo predefinido e expediente. Identificadores legais ficam não configurados. Formulários validam relações, duplicidades e alterações pendentes; operações usam revisão e feedback de persistência.

Expedientes por organização, unidade, profissional e serviço aceitam dias e intervalos. Bloqueios podem atingir organização, unidade, profissional, sala ou serviço. A disponibilidade cruza duração, horários, intervalos, recursos e compromissos existentes. Consultas conflitantes são sinalizadas, preservadas e podem receber tratamento administrativo. Remotos dispensam sala física.

Serviços oferecem duração/preço de referência para novos registros. Alterações não reescrevem consultas e cobranças históricas. Profissionais novos entram no catálogo, atribuições de tarefas e regras de repasse demonstrativas. Unidades/setores alimentam filtros. Desativação com responsabilidades pendentes exige redistribuição; histórico/autoria permanecem.

Preferências individuais incluem nome de exibição, tema, navegação, página inicial autorizada, notificações locais e formatos de agenda/calendário. Não há envio externo.

## Permissões e contas

Os cinco logins permanecem inalterados. Novos usuários são metadados sintéticos, sem credencial ou autenticação real. Contas fixas preservam identidade, perfil e ativação; nome de exibição e unidades autorizadas podem ser configurados.

A matriz restringe capacidades dentro do limite original de cada perfil. Não amplia privilégios, altera vínculos assistenciais, libera dados de outro paciente ou concede administração. A proprietária permanece administradora; propriedade não concede prontuários irrestritos. Escopos são fixos e exibidos. Desabilitar visualização também impede mutações dependentes. Ações financeiras e clínicas são independentes. Preferência de página inicial usa destino permitido ou fallback. Visitante alterna experiências sintéticas em `/demo`; não administra outras sessões.

Menus, páginas e operações locais consultam essas regras. Isso simula UX e não oferece autenticação, autorização de servidor ou RBAC de produção. Histórico administrativo contém autor, instante, ação, recurso e resumo sem conteúdo clínico; não é trilha segura de auditoria.

## Limitações e próxima etapa

- Organização única e fuso suportado America/Sao_Paulo; calendário demonstrativo de agendamento limitado ao cenário 2026–2027.
- Novos profissionais podem usar agenda, financeiro e projetos; modelos clínicos e experiências assistenciais continuam vinculados aos quatro profissionais originais. Não há criação automática de modelos clínicos nem comprovação de habilitação.
- Recursos textuais pertencem às salas; não existe agenda separada de equipamento móvel compartilhado.
- Sem upload real de logotipo, credenciais novas, backend, mensagens externas ou processamento financeiro.
- Persistência local não oferece concorrência transacional entre abas ou recuperação de produção.
- Testes de navegador cobrem Chromium, teclado, tamanhos responsivos e temas; não constituem certificação WCAG ou validação com todas as tecnologias assistivas.
- Próxima etapa: especificar modelos assistenciais para novos profissionais, recursos compartilhados e regras organizacionais adicionais. Antes de produção, projetar autorização no servidor, isolamento, concorrência, auditoria e recuperação.

As fases anteriores foram inspecionadas pelas implementações e documentação presentes. Limitações dos módulos anteriores permanecem documentadas nos respectivos arquivos; esta etapa não presume funcionalidades ausentes como concluídas.

## Validação executada

- `npm run lint`: aprovado.
- `npx tsc --noEmit`: aprovado.
- `npm run build`: aprovado, 259 páginas geradas.
- `npx playwright test`: 164 testes aprovados em Chromium (1,8 min), incluindo 19 casos administrativos e regressão dos módulos existentes.
- Revisão visual dos artefatos desktop claro (1440 px) e mobile escuro (390 px).

Problemas corrigidos: catálogos estáticos desconectados, duração/preço atuais aplicados indevidamente à validação histórica, ausência de conflitos por configuração de recursos, cabeçalho com overflow em tablet, filtros de projetos sem unidades configuráveis e permissões de módulo sem efeito consistente em operações dependentes.
