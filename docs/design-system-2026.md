---
tipo: implementacao-design-system
produto: fluxora
data: 2026-11-21
status: implementado-validado-localmente
---
# Fluxora — aplicação da diretriz SaaS

## Base e decisões

Fontes: `AGENTS.md`, `product-brief.md`, `ux-guidelines.md`, `permissions.md`, `module-architecture.md`, `ux-refinement.md` e `design-system.md`; [[06 - Recursos/Diretriz_Design_System_SaaS]], [[06 - Recursos/UX_Leis_e_Principios_Diretriz]] e [[04 - Conhecimento/Estudos/Branding/Golden Circle/03 - Golden Circle - branding e UX]]. Consulta em 2026-11-21, síntese em paráfrase. Aplicados os prompts 01 e 02, modelo de briefing e checklist de validação do Vibe Coding Toolkit Adaptado, sem alterar seus originais.

**WHY:** organizar tempo, informações e tarefas da clínica por contexto profissional. **HOW:** reutilizar a base e os módulos existentes, com padrões previsíveis, privacidade de apresentação e estados honestos. **WHAT:** reformulação das foundations e da interface, sem novos módulos de negócio.

## Inventário e preservação

Next.js/React/TypeScript strict, CSS/Tailwind, React Hook Form/Zod, Lucide, next-themes e Playwright. Marca, Inter local, paleta violeta, contratos e rotas preservados. O projeto é demonstrativo: sessão por aba, fixtures sintéticas e autorização local de apresentação. Esta revisão não transforma o demo em sistema de produção.

## Foundations

`src/app/tokens.css` define cores semânticas de marca, texto, superfícies e estados nos dois temas; contraste de controles separado de divisórias; escala de espaço 4–48 px; tipografia 12/14/16/18 e título 26–32 px; raios 9/12/16 px; sombras pequena, padrão e overlay; sidebar 248/72 px; header 72 px desktop e 64 px mobile; conteúdo até 1360 px. Motion 140/200/280 ms e curvas standard/enter. Breakpoints CSS preservados por módulo, com workspace mobile em 760 px e tabelas em 640 px; ajustes compactos em 360 px.

Os aliases públicos `--primary`, `--canvas`, `--surface`, `--text`, `--muted` e os estados mantêm compatibilidade com os módulos. Tokens de status e relações entre cobrança, prazo e situação administrativa permanecem distintos. Ícones Lucide continuam como linguagem única.

## Componentes, variantes e estados

| Família | Implementação e estados |
| --- | --- |
| Botões/links | Primitiva Button existente: primary/outline/ghost, default/sm/icon; hover/focus/active/disabled e loading com aria-busy |
| Campos/filtros | Controles existentes e forms por módulo; borda semântica, foco, invalid, required e validações React Hook Form/Zod preservadas |
| Cards e indicadores | Card existente; hierarquia de títulos, métricas e detalhes; números tabulares e ícones contextuais |
| Tabelas/listas | DataTable e listagens existentes; tabela com rolagem contida e cards mobile; estados vazios e feedback preservados |
| Abas/menus | Padrões existentes e seleção atual; header contextual adicional com breadcrumbs reais |
| Drawer/modal/tooltip | Primitivas existentes; fundo inerte, Escape, foco, retorno ao acionador e nomes acessíveis |
| Estados | Badge/StatusBadge/StatusSelect preservados; Feedback compartilhado para informação, erro e sucesso; LoadingState e Skeleton na rota |
| Calendários/gráficos | Componentes existentes e dados derivados da mesma base; sem introduzir métricas, visão de agenda ou disponibilidade remota |
| Motion | Estados e loading dentro da preferência de movimento; sem efeitos cinematográficos nas tarefas operacionais |

## Jornadas preservadas

Entrada → seleção de experiência → workspace por perfil ou portal. Recepção: agenda/filtros → cadastro → solicitação/remarcação/confirmação/chegada. Profissional: agenda própria → atendimento → rascunho/finalização/documento. Paciente: consulta própria → solicitação → histórico/documento liberado/notificações. Projetos: projeto → lista/Kanban → tarefa → alteração de etapa/pendências. Financeiro e configuração administrativa continuam no escopo já existente, com seus controles e limites demonstrativos.

## Fricções tratadas

- A busca global desabilitada cedia espaço no header sem ajudar a tarefa; o header passa a mostrar localização real e links de retorno.
- Metadados pequenos e raios duplicados foram ajustados com escala compartilhada.
- Sidebar extensa ganha rolagem, preservando todos os destinos por perfil.
- Indicadores ganham hierarquia e ícones. As tarefas administrativas ficam após o resumo clínico, preservando acesso completo.
- No mobile, indicadores em duas colunas reduzem a distância até a agenda; entradas de formulário com 16 px evitam texto excessivamente pequeno.
- Erros de armazenamento preservam classe/contrato anteriores e usam Feedback compartilhado. A falha continua bloqueando gravações, sem falso sucesso.

## Segurança técnica e limites

O build inicial foi bloqueado por vulnerabilidades reportadas em Next.js 16.4.3. Atualização de patch para 16.4.6 e alinhamento de eslint-config-next, com package-lock correspondente; sem migração de framework. Fonte primária: [comunicado oficial de novembro de 2026](https://nextjs.org/blog/november-2026-security-release). A aplicabilidade de cada CVE não foi equiparada a exploração demonstrada. Auditoria de dependências de produção e testes constam no relatório consolidado.

O registro literal “A+B+C” não foi encontrado. A direção comprovada em `design-system.md` foi preservada; confirmação da referência permanece pendente. Hipóteses de melhoria de eficiência não foram medidas com usuários. Emulação, contraste e testes automatizados não constituem certificação WCAG ou ensaio físico em iPhone.

## Evidências

[[02 - Projetos/Design System Fluxora e Pets/2026-11-21 - Relatorio consolidado]] reúne arquivos, capturas, resultados, branch, commit, Preview e restauração. `tests/e2e/design-system.spec.ts` acrescenta verificações de contexto da rota, temas, tokens, movimento reduzido e capturas de seis áreas nos dois temas e em desktop/mobile.

Validação final local em 2026-11-21: lint, TypeScript e build aprovados; 207 testes Playwright aprovados em 2,9 minutos. A auditoria das dependências de produção retornou zero vulnerabilidades. A auditoria completa ainda registra sete achados moderados nas ferramentas de desenvolvimento relacionadas a ESLint/TypeScript/minimatch; não foi aplicado um ajuste amplo de dependências fora do patch necessário para liberar o build. Emulação de navegador e testes locais não validam serviços de produção.

As melhorias de validação em português e recuperação dos campos de `login-form.tsx` já estavam presentes ao iniciar esta execução. Foram preservadas e incorporadas à branch para manter o Preview equivalente ao código testado; não são atribuídas como implementação nova desta rodada. Outros arquivos de auditoria local preexistentes permanecem fora do commit.
