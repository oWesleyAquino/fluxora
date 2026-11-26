# Fluxora

Projeto conceitual de portfólio: uma experiência SaaS de gestão clínica multidisciplinar com dados inteiramente sintéticos. A Clínica Aurora e seus personagens não representam clientes, profissionais habilitados ou pessoas reais.

**URL pública:** a preencher após publicação autorizada.

## Problema e objetivo

Agendas, cadastros, registros de atendimento, cobranças e atividades administrativas frequentemente exigem mudanças de contexto. O Fluxora explora uma interface integrada na qual cada perfil encontra primeiro suas tarefas frequentes, preservando a diferença entre operação administrativa e cuidado clínico.

O público do conceito inclui equipes de recepção, profissionais de saúde, gestão, financeiro e pacientes de clínicas multidisciplinares. Não há alegação de uso real, pesquisa com usuários, resultados clínicos ou métricas de conversão.

## Experiência e design system

Workspace com navegação lateral recolhível; Portal com navegação inferior no celular e linguagem simples. Design com Inter local, violeta `#6258E8`, tokens semânticos, temas claro/escuro, foco visível, feedback e movimento reduzido. Drawers preservam contexto; ações importantes exigem confirmação. Acessibilidade usa WCAG 2.2 AA como referência, sem certificação de conformidade.

## Funcionalidades demonstrativas

- Agenda diária/semanal, busca, filtros, criação, confirmação, chegada, reagendamento e cancelamento; validação de horários e conflitos de paciente, profissional e sala.
- Pacientes: cadastro, edição, ficha, pesquisa, filtros e projeções administrativas conforme perfil.
- Atendimentos: modelos por profissão, rascunhos, revisão, finalização e retificação com vínculo individual.
- Documentos fictícios: prévia, revisão, liberação explícita no portal e download com identificação sem validade clínica.
- Financeiro: cobranças, parcelas, pagamentos simulados, conciliação, pacotes, repasses e relatórios/CSV.
- Portal de Ana Martins: consultas, solicitações, documentos disponibilizados, pagamentos próprios, notificações e contato cadastral.
- Projetos: lista/Kanban, responsáveis, checklist, subtarefas, comentários e rotinas geradas manualmente sem duplicação.
- Gestão: organização, unidades, salas, equipe, setores, especialidades, serviços, horários, bloqueios, permissões demonstrativas e preferências.
- Sessão compartilhada entre experiências na mesma aba, restauração e saída explícita.

A central documental administrativa global e a pesquisa global não estão implementadas; são identificadas como indisponíveis. Documentos contextuais dos atendimentos e do portal estão disponíveis.

## Contas públicas

São credenciais fictícias e deliberadamente públicas, validadas no cliente.

| Experiência | E-mail | Senha |
|---|---|---|
| Visitante | visitante@crmfluxora.com | visita123 |
| Médica proprietária | medico@crmfluxora.com | medico123 |
| Recepção | secretaria@crmfluxora.com | secretaria123 |
| Financeiro | financeiro@crmfluxora.com | financeiro123 |
| Paciente | paciente@crmfluxora.com | paciente123 |

Entre em `/login`. Visitante escolhe a experiência em `/demo`. O paciente está ligado ao ID estável `pat-ana`. A propriedade da clínica não concede acesso irrestrito aos registros dos outros profissionais. Criar um usuário administrativo não cria uma credencial de login.

## Tecnologias

Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS, CSS Modules, primitivas locais no padrão shadcn/ui, React Hook Form, Zod, Lucide, next-themes e Playwright. Versões exatas estão no lockfile. Sem backend, banco remoto, analytics ou gateway de pagamento.

## Estrutura

```text
src/app/                   Rotas e layouts
src/components/            UI, providers e módulos
src/lib/clinic/            Base, validação, agenda e atendimentos
src/lib/admin/             Catálogo organizacional e permissões
src/lib/finance/            Operações financeiras simuladas
src/lib/portal/             Solicitações e notificações próprias
src/lib/projects/          Projetos, tarefas e recorrência
tests/e2e/                Testes de navegador e domínio
docs/                     Especificações, auditoria e evidências
```

## Executar localmente

Node.js compatível com Next (mínimo 20.9; auditoria executada com Node 24.18) e npm. Nenhuma variável de ambiente é necessária. Não cadastrar segredos nem dados reais.

```bash
npm ci
npm run dev
```

Abra `http://localhost:3000/login`. Para conferir a versão de produção:

```bash
npm run build
npm run start
```

## Testes

```bash
npm run lint
npx tsc --noEmit
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
```

No PowerShell com scripts bloqueados, use `npm.cmd` e `npx.cmd`. Os testes usam build de produção e iniciam um servidor próprio em `127.0.0.1:3100`; mantenha essa porta livre. Capturas e traces transitórios ficam em `test-results/`. As principais capturas de portfólio estão em [docs/screenshots](docs/screenshots).

Resultados e limites da auditoria atual estão em [docs/final-report.md](docs/final-report.md); o inventário e diagnóstico estão em [docs/final-audit.md](docs/final-audit.md).

A rodada posterior de refinamento de dashboard, navegação, estados semânticos e tabelas está em [docs/ux-refinement.md](docs/ux-refinement.md), com capturas antes/depois e testes específicos.

Essa revisão ampliou a regressão para **195 testes aprovados**, mantendo build, lint e TypeScript strict válidos. Nenhuma dependência nova foi adicionada.

Validação de 30/10/2026: lint, TypeScript strict e build aprovados (259 páginas); **189 testes aprovados em Chromium**, mais dois cenários repetidos após corrigir a geração das capturas. A revisão cobre as sete resoluções solicitadas em ambos os temas, sem equivaler a certificação WCAG ou teste em dispositivos físicos. Nenhum bloqueador conhecido para publicação como demo sintético foi encontrado nos cenários executados; a hospedagem ainda precisa ser configurada e verificada.

## Dados, persistência e limites

`ClinicData` v7 contém uma base lógica por IDs estáveis. Alterações persistem em sessionStorage na aba e aparecem nos outros perfis dessa aba. Recarregar mantém o cenário; restaurar limpa as alterações. Abas independentes não sincronizam; uma aba duplicada pode receber cópia inicial pelo comportamento do navegador. O tema é preferência separada em localStorage. Sair encerra a experiência sem apagar o cenário sintético.

O relógio do cenário é fixo em 29/10/2026, 09:00 Brasília. Disponibilidade e política de agendamento são demonstrativas. Novos profissionais não recebem modelos clínicos automaticamente. Ocupação administrativa é nominal; recursos móveis compartilhados não têm agenda própria.

Todas as informações e senhas são públicas no cliente. Filtros e permissões locais simulam UX; não oferecem autenticação, RBAC ou proteção de dados sensíveis de produção. Não inserir informações reais. Não há assinatura profissional, documento com validade clínica, envio real de mensagens ou movimentação de dinheiro. Não alegamos conformidade LGPD, validação médica ou acessibilidade completa.

## Publicação e próximos passos

Publicar apenas como demonstração pública sintética, após autorização. Vercel: preset Next.js, raiz do repositório, instalação `npm ci`, build `npm run build`, sem variáveis de ambiente obrigatórias. Configure o repositório remoto e preencha a URL pública após o deploy. Não definir exportação estática: há rotas dinâmicas e renderização parcial.

Antes do primeiro commit, revisar `git status` e todos os arquivos novos; o workspace contém módulos ainda não rastreados. Não incluir `.env`, `.next`, `node_modules` ou artefatos temporários.

```bash
git status --short
git diff --check
git add .
git diff --cached --stat
git commit -m "Consolida demonstração Fluxora e auditoria final"
# Após configurar o remoto e autorizar a publicação:
git push -u origin <branch>
# Alternativamente, importar o repositório no painel da Vercel.
```

Nada é enviado ou publicado por esses documentos. Para evolução: central documental global, pesquisa, modelos assistenciais configuráveis e testes com leitores de tela/navegadores adicionais. Qualquer uso real exige um projeto próprio de backend, autenticação, autorização contextual, isolamento, auditoria, concorrência e recuperação.

## Licença e créditos

Não há licença de distribuição definida para o código deste projeto; o titular deverá escolhê-la antes de oferecer reutilização pública. Não presumir uma licença permissiva. Dependências mantêm suas próprias licenças. Créditos: Next.js/React, Tailwind CSS, Radix, Zod, React Hook Form, Lucide, next-themes, Playwright e Inter. Não foram usados logotipos de clínicas reais ou imagens pessoais.


## QA final e execução independente · 2026-11-25

[Case, execução e checklist de publicação](docs/2026-11-25%20-%20Case%20e%20aprovacao.md).

Comando após build: `npm run start -- --hostname 127.0.0.1 --port 4303`. URL: http://127.0.0.1:4303/ . Cada aplicação tem aprovação separada; os resultados de Chromium, Firefox e WebKit estão no relatório da Fase 03. WebKit não equivale a Safari real. Publicação permanece pendente.


## Versão aprovada para publicação · 2026-11-26

Aprovação visual individual informada pelo usuário na Fase 04. Identidade, funcionalidades e limitações demonstrativas preservadas. [Case e checklist](docs/2026-11-25%20-%20Case%20e%20aprovacao.md). Safari real, dispositivos físicos, leitores de tela, Core Web Vitals de campo e direitos/licenças continuam pendentes de conferência, sem declaração de aprovação automática. Screenshots locais da versão modernizada em `docs/case-fase04/`.

<!-- ENTREGA-FASE04 -->
## Entrega da Fase 04 · 2026-11-26

Publicado e validado: [Fluxora](https://fluxora-alpha.vercel.app). [Case atualizado, capturas e limites](docs/2026-11-26%20-%20Publicacao%20e%20evidencias.md). Os registros de pendência datados da Fase 03 abaixo/acima são históricos, anteriores ao aceite informado na Fase 04.
