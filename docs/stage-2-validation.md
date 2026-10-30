# Segunda etapa — refinamento e validação

Registro histórico da etapa 2. O escopo atual de Agenda e dados compartilhados
está em `docs/clinic-aurora.md`; as limitações abaixo descrevem o momento daquela entrega.

## Resultado

A estrutura de Server Components, os tokens e as rotas existentes foram
preservados. Apenas seleção/consulta de dados fictícios foi adicionada ao médico;
nenhuma ação clínica, cadastro real, cobrança, backend ou pagamento foi implementado.
Não houve push nem publicação.

## Arquivos desta etapa

| Arquivo | Alteração |
|---|---|
| `src/app/globals.css` | Feedback, estados, transições, drawer, tooltips e responsividade |
| `src/app/(workspace)/loading.tsx` | Estado honesto de navegação em carregamento |
| `src/components/auth/login-form.tsx` | Feedback e bloqueio de envio durante navegação |
| `src/components/demo/experience-picker.tsx` | Carregamento vinculado à transição e retorno ao seletor |
| `src/components/dashboard/role-dashboard.tsx` | Composição preservada com interações extraídas |
| `src/components/dashboard/doctor-appointments.tsx` | Seleção por teclado/toque e consulta fictícia em drawer |
| `src/components/dashboard/week-chart.tsx` | Valores acessíveis por hover, foco e toque |
| `src/components/layout/workspace-shell.tsx` | Menu mobile modal, recolhimento, foco e link de salto |
| `src/components/layout/workspace-navigation.tsx` | Navegação compartilhada e módulos indisponíveis por experiência |
| `src/components/layout/portal-shell.tsx` | Identidade consistente com a rota e reinício pelo portal |
| `src/components/providers/demo-session-provider.tsx` | Versão de reset para os estados demonstrativos |
| `src/components/ui/drawer.tsx` | Diálogo nativo, Escape, overlay, ciclo e restauração de foco |
| `src/components/ui/tooltip.tsx` | Hover/foco, Escape, permanência ao apontar e posição na viewport |
| `src/lib/demo-appointments.ts` | Fixtures públicas, tipadas e inteiramente fictícias |
| `src/lib/modules.ts` | Registro de módulos e resolução de experiência por prefixo |
| `playwright.config.ts` | Chromium, servidor de produção local e traces de falha |
| `tests/e2e/demo.spec.ts` | 23 casos de teste de navegador |
| `package.json`, `package-lock.json` | Playwright apenas como dependência de desenvolvimento e script de testes |
| `.gitignore` | Capturas, traces e relatórios de testes fora do Git |
| `README.md` | Instruções para reproduzir a validação |
| `docs/product-brief.md`, `docs/permissions.md` | Escopo atualizado e limites da simulação |
| `docs/module-architecture.md` | Organização dos módulos e próximos passos de Agenda |
| `docs/stage-2-validation.md` | Este registro |

Outras alterações que já existiam no workspace foram preservadas. A correção
anterior de montagem do ThemeToggle continua intacta.

## Comportamentos e problemas corrigidos

- Itens de atendimento são botões reais, com seleção, hover e foco visíveis.
  O painel apresenta somente pessoa fictícia, horário, duração, sala e situação.
- O drawer fecha pelo botão, Escape e clique iniciado e terminado no overlay.
  Um arrasto iniciado dentro do painel não é tratado como clique fora.
  O diálogo deixa o fundo inerte, contém Tab/Shift+Tab, restaura foco e bloqueia
  rolagem do fundo enquanto aberto.
- O menu mobile usa a mesma primitiva modal; a sidebar desktop escondida deixa
  de participar do teclado. Mudar para desktop fecha o menu e libera a rolagem.
- Sidebar e gráficos possuem tooltips consultáveis pelo teclado. Tooltips podem
  ser dispensados por Escape e apontados sem desaparecer; próximos ao topo,
  aparecem abaixo do gatilho para não interceptar o clique.
- O seletor usava um estado persistente de carregamento, que o cache de rotas do
  Next preservava ao voltar. O estado agora acompanha a transição de navegação.
- Nomes de perfis em acesso direto correspondem à experiência da rota. Isso é
  consistência de apresentação, sem controle de acesso ou autorização real.
- Reiniciar redefine o perfil e a versão dos estados demonstrativos, preservando
  a árvore de navegação do Next. A sessão segue isolada por aba.
- Tokens, estados disabled/loading, alvos mobile, quebra de texto, espaçamento
  do aviso de demo e empilhamento do cabeçalho do portal foram refinados.
- Transições de 120–240 ms e expansão da sidebar em 180 ms; movimento reduzido
  desativa animações. Cards apenas informativos não ganharam ações falsas.
- Os módulos futuros permanecem identificados como indisponíveis, sem links
  ativos nem páginas vazias. A tabela de destinos reservados está na arquitetura.

## Validação executada

Executada localmente em 29/10/2026, com build de produção:

| Comando | Resultado |
|---|---|
| `npm.cmd run lint` | Aprovado, sem erros ou avisos de lint |
| `npx.cmd tsc --noEmit` | Aprovado, sem erros de tipos |
| `npm.cmd run build` | Aprovado, todas as rotas existentes geradas |
| `npm.cmd run test:e2e` | **23 aprovados**, Chromium, execução final em 14,4 s |

Foram usados os wrappers `.cmd` por causa da política de scripts do PowerShell.
O navegador de testes e o encerramento do servidor exigiram execução permitida
fora do sandbox. O servidor local de testes foi encerrado ao final da suíte.

Cobertura: cinco contas públicas e seus destinos, recarregamento, erro de login,
alternância repetida entre as quatro experiências, reset, isolamento de abas,
armazenamento bloqueado, sidebar expandida/recolhida, nomes acessíveis e tooltips,
light/dark/system, persistência de tema, erros de execução/hidratação, drawer,
teclado, overlay, movimento reduzido, toque e mudança de viewport com menu aberto.

Os cinco destinos foram verificados sem overflow horizontal em larguras de
1440, 1280, 1024, 768, 390 e 320 px. O portal também foi verificado em 320 px no
tema escuro. Capturas de desktop, tablet, mobile, drawer e menu foram inspecionadas.
Artefatos reproduzíveis ficam em `test-results/` e são ignorados pelo Git.

## Pendências e limites

- O Next avisa sobre um `package-lock.json` externo em `Documents/Dev`; ele é
  ignorado. O aviso não impediu build ou testes. Nenhum arquivo externo foi alterado.
- A validação automatizada usa Chromium e emulação de viewport/toque. Não houve
  teste em aparelhos físicos, Safari/Firefox ou com leitor de tela; isto não é
  certificação completa de WCAG 2.2 AA.
- Módulos completos seguem planejados. Agenda da Recepção é o próximo fluxo;
  sua sequência e critérios estão em `docs/module-architecture.md`.
- Autenticação, RBAC, autorização contextual, backend e armazenamento de dados
  de negócio continuam fora desta demonstração. Não inserir dados reais.
