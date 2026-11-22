# Design system Fluxora

## Direção visual

Uma interface de trabalho clínico que organiza o tempo e o contexto: violeta identifica orientação e foco; a agenda aparece como uma linha temporal legível, em vez de um funil comercial ou de uma parede de cards idênticos. O workspace é compacto e operacional; o portal reduz a navegação e amplia o espaço de leitura.

## Tokens de cor

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--primary` | `#6258E8` | `#8D85FF` | Ação principal e orientação |
| `--primary-hover` | `#4F46C7` | `#A49EFF` | Hover/ênfase |
| `--canvas` | `#F8F9FC` | `#111318` | Fundo da aplicação |
| `--surface` | `#FFFFFF` | `#1B1E26` | Painéis e campos |
| `--text` | `#171923` | `#F4F5F8` | Texto primário |
| `--muted` | `#626878` | `#A7ACB9` | Texto secundário |
| `--border` | `#E5E7EF` | `#303440` | Divisórias e contornos |
| `--success` | `#16794A` | `#57C58A` | Estado positivo |
| `--warning` | `#8A5A00` | `#F1C36A` | Atenção |
| `--danger` | `#B42336` | `#FF8792` | Erro e risco |
| `--info` | `#175EAB` | `#81BAFF` | Execução e processamento |

Validar contraste de texto, estados e foco contra o fundo real antes de introduzir novas combinações. Cor nunca é o único indicador.

## Tipografia

- Inter variável, servida localmente; fallback sans-serif do sistema.
- Título de página: 28–32 px, peso 600–650, altura de linha compacta.
- Título de seção: 16–18 px, peso 600.
- Texto padrão: 14–16 px, altura de linha 1.5.
- Rótulos e metadados: mínimo 12 px, sem tracking excessivo.

## Espaçamento e geometria

- Escala base: `4 / 8 / 12 / 16 / 24 / 32 / 48 px`.
- Raio de card: `12 px`; campos e botões: `9 px`.
- Sidebar: `248 px` expandida, `72 px` compacta.
- Header: `64 px`.
- Conteúdo com largura de leitura controlada; em mobile, margens de `16–20 px`.

## Layouts

```text
Workspace (desktop)                 Portal (mobile-first)
┌───────────┬──────────────────┐    ┌─────────────────────┐
│ sidebar   │ header / contexto│    │ Fluxora   tema      │
│ 248 / 72  ├──────────────────┤    ├─────────────────────┤
│ navegação │ título e ações   │    │ resumo / agenda     │
│ por perfil│ agenda / resumo  │    │ conteúdo em coluna  │
└───────────┴──────────────────┘    └─────────────────────┘
```

Alinhamento predominantemente à esquerda. Centralizar apenas estados vazios e telas de acesso; não justificar parágrafos. No mobile, a navegação do workspace abre sob demanda e o portal permanece em coluna única.

## Componentes e interação

- Primitivas locais compatíveis com o padrão shadcn/ui: botão, card, badge e campo; HTML semântico e estados explícitos.
- Foco visível com contorno de pelo menos 2 px e afastamento perceptível.
- Hover e pressed não substituem foco; respeitar `prefers-reduced-motion`.
- Cards organizam conteúdo relacionado, não decoram métricas sem hierarquia.
- Alertas, status e indisponibilidade sempre combinam texto e aparência.
- Tema claro/escuro usa tokens semânticos e escolha persistida pelo `next-themes`.

## Estados semânticos — revisão consolidada

`Badge` é a primitiva existente; `ui/status.tsx` acrescenta `StatusBadge`, `StatusSelect`, `PriorityBadge`, `TaskStatusBadge`, `AppointmentStatusBadge` e `DeadlineIndicator`, sem criar uma segunda primitiva de badge.

Tons: neutral/cinza, primary/roxo, info/azul, success/verde, warning/âmbar e danger/vermelho. `--status-color` define texto; `--status-icon`, `--status-bg`, `--status-border`, `--status-hover` e `--status-focus` derivam os demais estados. Fundos usam mistura de 7% com a superfície; bordas 30%; hover 12%. Roxo semântico usa `--primary-hover` no claro e `--primary` no escuro para preservar contraste. Seletores mantêm labels e opções nativas; foco visível usa o token global. Transições só são aplicadas sem preferência por movimento reduzido.

Situação operacional e prazo são dimensões distintas. Tarefas em andamento são azuis; revisão roxa; conclusão verde; etapas iniciais e arquivo neutros. Prioridade alta é âmbar; urgente vermelha. Alertas de prazo usam a referência explícita da Clínica Aurora, sem depender do relógio local: antes da data = atraso; hoje até sete dias = próximo; concluídas/arquivadas não exibem atraso. Data fica separada do badge para evitar sobreposição em tabelas.

Financeiro reutiliza `ChargeBadge` em equipe e portal: quitada verde, parcial roxa, pendente âmbar, vencida vermelha e cancelada/reembolsada neutras. Parcial vencida apresenta simultaneamente “Parcialmente paga” e “Saldo vencido”; pagamento informado ganha “Em processamento” azul, sem equivaler a liquidação ou conciliação. Não há alteração de valores, ledger ou datas para obter cores.

Agenda preserva estados existentes: solicitada neutra, agendada roxa, confirmada/realizada verdes, aguardando âmbar, cancelada neutra e falta vermelha. Quando há chegada e registro clínico em rascunho, equipe visualiza “Em atendimento · rascunho” azul como apresentação derivada; não é novo estado persistido nem prova de realização. Portal mantém apenas a situação administrativa, sem consultar notas internas.

## Programa de Design System — 2026-11-21

Complemento implementado a partir de [[06 - Recursos/Diretriz_Design_System_SaaS]], sem substituir as decisões originais acima. Fontes de UX, arquitetura e Golden Circle, jornadas, testes e limites estão detalhados em `design-system-2026.md`.

- Foundations centralizadas em `src/app/tokens.css`, com os nomes e as cores aprovados para os temas claro e escuro.
- Escalas de tipografia, espaço, raios, elevação e motion; aliases de geometria e superfícies; contorno de campos distinguível das divisórias.
- Módulos existentes passam a reutilizar raios e bordas de campo. Estados semânticos anteriores são preservados.
- Header contextual `WorkspaceContext`, derivado da rota; sidebar com rolagem e indicação de página atual; navegação mobile conserva o Drawer acessível.
- Indicadores com ícones contextuais, números tabulares, contraste e hierarquia; agenda e indicadores clínicos precedem atividades administrativas.
- `Feedback`, `LoadingState` e `Skeleton` integram o aviso de falha de armazenamento e o carregamento de rota. `Button` aceita `loading` com `aria-busy` e bloqueio do acionamento.
- No celular, indicadores em duas colunas e formulários com tamanho de texto de 16 px; suporte a foco e movimento reduzido.

O registro literal da direção “A+B+C” não foi localizado nas buscas da execução. A aplicação preserva a direção efetivamente documentada: violeta, Inter, espaço de trabalho clínico operacional e portal com leitura confortável. A equivalência com “A+B+C” permanece pendente, sem interpretação inventada.
