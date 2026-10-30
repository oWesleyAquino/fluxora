# Prompt 06 — Financeiro e cobranças

## Entrega e rotas

Implementação incremental, com os mesmos pacientes, profissionais, serviços,
agendamentos e registros clínicos da Clínica Aurora. As cinco contas/senhas foram
preservadas. Nenhuma dependência foi instalada, nenhum backend foi adicionado.

| Contexto | Base |
|---|---|
| Financeiro | `/workspace/financeiro` (dashboard) e `/workspace/financeiro/financeiro` |
| Médica/gestão | `/workspace/medico/financeiro` |
| Recepção | `/workspace/recepcao/financeiro` (projeção restrita) |
| Ana Martins | `/portal/paciente/financeiro` (somente dados próprios) |

As bases respeitam o segmento `financeiro` já reservado na arquitetura/sidebar.
Subrotas: `/cobrancas`, `/cobrancas/novo`, `/cobrancas/[chargeId]`, `/recebimentos`,
`/conciliacao`, `/repasses`, `/pacotes`, `/relatorios`. O adaptador de rotas usa
optional catch-all com validação explícita dos segmentos, sem duplicar telas.
URLs desconhecidas retornam indisponibilidade/404; não são páginas vazias.

## Conceitos e regras administrativas

### Cobranças

- Emissão: rascunho, emitida ou cancelada.
- Liquidação calculada: pendente, parcialmente paga, paga ou reembolsada.
- Vencimento calculado separadamente: parcelas pendentes anteriores à referência
  do cenário tornam a cobrança vencida. Uma cobrança emitida pode estar pendente.
- Valores são inteiros em centavos. Formulários aceitam duas casas decimais;
  conversão não depende de arredondamento de números monetários de ponto flutuante.
- Até 12 parcelas mensais de cartão, sem juros simulados. Centavos residuais são
  distribuídos nas primeiras parcelas, preservando o total. Datas como 31/10
  viram 30/11 e 31/12, sem transbordar meses.
- Desconto administrativo autorizado no protótipo: até 50%. Valor de cobrança
  entre R$ 1,00 e R$ 100.000,00. Não representa política de cobrança universal.
- Duplicidade é impedida por agendamento e por dados administrativos equivalentes
  em cobranças avulsas. O vínculo confere paciente, profissional e serviço.
- Revisão precede emissão. Voltar mantém os campos; alterações não salvas geram
  aviso ao navegar. Rascunhos podem ser retomados, revisados e emitidos pela central.
- Edição exige revisão atual e ausência de transações informadas/confirmadas;
  não altera cobranças de pacote. Alterações preservam eventos administrativos.
- Cancelamentos exigem motivo. Recebimentos exigem reembolso integral antes de
  outras ações; reembolsos parciais não estão implementados.

### Pagamentos e conciliação

Pix, cartão, boleto e presencial são simulações locais. Não há QR Code, chave Pix,
código de barras, número de cartão, conta bancária ou gateway real.

O fluxo permite informar pagamento, simular confirmação, falha e tentativa
cancelada. Falhas/cancelamentos não liquidam a cobrança. Pagamentos confirmados
geram identificador de recibo **fictício e sem validade fiscal**. O recibo permanece
identificado como estornado após reembolso.

Informado → confirmado → conciliado são ações distintas. Valor informado pode
divergir do saldo; a conferência mostra a diferença. Ajustes de valor exigem
justificativa, preservam o valor originalmente informado e ficam no histórico.
Valor menor que a parcela pode representar pagamento parcial; confirmação acima
do saldo é impedida. Conciliação exige confirmação e só pode ocorrer uma vez.

O reembolso integral estorna os recebimentos da cobrança. Se houver repasse já
pago, é necessário estornar primeiro a apuração vinculada. Nenhum desses passos
movimenta dinheiro. A data financeira usa 29/10/2026, a referência explícita do
cenário; o histórico de ações registra também o instante real da interação.

### Pacotes

Cadastro vincula paciente, serviço/profissional, quantidade e valor total.
Emitir cobrança ao cadastrar é uma escolha explícita, inicialmente desmarcada.
Não há uso automático de sessões.

Registrar utilização exige um atendimento realizado do mesmo vínculo, sem
cobrança individual ativa ou utilização anterior. Cancelamentos e ausências não
consomem sessões. Utilizadas/restantes são derivadas das utilizações elegíveis.
Reverter uso exige motivo e preserva histórico; um repasse pago impede reversão
até o estorno administrativo correspondente.

Cancelar pacote exige desfazer utilizações e resolver valores informados ou
recebidos. Cobranças sem recebimentos são canceladas junto com o pacote mediante
essa ação explícita. Pacotes sem cobrança são permitidos, mas não geram base de
repasse enquanto não houver recebimento elegível vinculado.

### Repasses

Regras por profissional: percentual (0–100%) ou valor fixo por atendimento,
limitado ao recebido. Valor padrão da fixture: 40%, puramente demonstrativo.
A competência usa a data do atendimento, e não a data da transação.

Elegibilidade exige atendimento realizado e cobrança integralmente paga e
conciliada. Sessões de pacote recebem uma fração do valor líquido contratado,
com distribuição determinística dos centavos por posição da sessão. Não há
duplicação de base entre cobrança individual e pacote.

Apurar preserva regra, linhas e ajuste, separadamente de registrar pagamento.
Ajustes exigem justificativa e têm limite absoluto de R$ 10.000,00; o total não
pode ser negativo. Mudanças posteriores de regra não reescrevem apurações.
Se a base mudar antes do pagamento, a ação é bloqueada: cancelar/estornar e
gerar outra apuração. Uma competência/profissional só possui uma apuração ativa.
Regras fiscais/trabalhistas, tributos, folha e ERP contábil estão fora do escopo.

## Dashboard, relatórios e exportações

Os indicadores usam cobranças, parcelas e transações, sem totais independentes:

- Recebimentos líquidos: confirmados/conciliados por data financeira, menos
  estornos do período.
- A receber e vencidas: saldo das parcelas cujo vencimento está no período,
  excluindo rascunhos, cancelamentos e cobranças integralmente reembolsadas.
- Pagamentos a conferir: informados ou confirmados ainda não conciliados.
- Recebimentos agrupados por intervalo, serviço e profissional.

O dashboard prioriza conferência, vencimentos e cobranças relacionadas a
agendamentos administrativamente encerrados. Gráfico tem valores por foco,
toque/hover e Escape; movimento reduzido desativa animações.

CSV local disponível para cobranças filtradas e relatórios por serviço, com
valores em centavos e proteção contra fórmulas inseridas em campos textuais.
Não há transmissão de arquivos ou relatórios externos.

## Integração e migração

Schema **v4**, na chave histórica `fluxora-clinic-v1`. Migração de v1/v2/v3
preserva pacientes, agenda, prontuários e documentos. Na migração, os antigos
saldos administrativos são importados explicitamente uma vez para cobranças e
transações, com IDs estáveis. Essa importação não é uma regra de faturamento
automático para consultas novas.

A fixture inclui dois pacotes: Gabriela/Fisioterapia e Ana/Nutrição. Dois
agendamentos associados a esses contextos não têm cobrança individual inicial.
Há uma confirmação parcial aguardando conciliação e um pagamento informado com
diferença de valor para explorar a conferência.

- Novos agendamentos e finalizações **não criam cobranças automaticamente**.
- Agenda e atendimento oferecem consulta/criação administrativa quando permitida.
- Ficha usa as cobranças da central, incluindo pacientes com cobrança avulsa e
  sem agendamento. Alterar nomes mantém os vínculos por ID.
- `financialStatus` do agendamento é somente uma projeção administrativa de
  compatibilidade. Indicadores financeiros leem o ledger financeiro, não esse campo.
- Operações financeiras não modificam campos, revisões ou documentos clínicos.
- Agenda com histórico de cobrança preserva paciente/serviço/profissional para
  não quebrar vínculos. Horário pode ser remarcado quando as regras já existentes
  permitirem; vencimento financeiro não é alterado silenciosamente.
- Isolamento por aba, recarregamento e reinício seguem o provider existente.
  Quota/armazenamento inválido bloqueiam gravação e não informam sucesso falso.

## Perfis

| Perfil | Comportamento demonstrativo |
|---|---|
| Financeiro | Gestão de cobranças, pagamentos, conciliação, pacotes, repasses e relatórios; sem conteúdo clínico |
| Médica proprietária/Camila | Gestão administrativa financeira; sem ampliação do acesso clínico |
| Profissional em exploração | Somente seus repasses, sem ações de gestão ou relatórios da clínica |
| Recepção | Situação/valores necessários e informação de pagamento presencial à vista para conferência; sem emissão, desconto, confirmação, conciliação, reembolso, repasse ou relatório |
| Paciente | Somente cobranças, transações, recibos e pacotes de Ana; simulação de pagamento próprio |
| Visitante | Explora as experiências com os mesmos dados sintéticos isolados da aba |

As regras são verificadas na UI e nas mutações demonstrativas. Todo o dataset é
público e está no cliente: isso não representa autorização segura, autenticação
ou RBAC de produção.

## Arquivos

### Criados

- `src/lib/finance/types.ts`
- `src/lib/finance/seed.ts`
- `src/lib/finance/selectors.ts`
- `src/lib/finance/operations.ts`
- `src/components/finance/finance-app.tsx`
- `src/components/finance/finance-route.tsx`
- `src/components/finance/finance.module.css`
- `src/components/finance/shared.tsx`
- `src/components/finance/dashboard.tsx`
- `src/components/finance/charge-list.tsx`
- `src/components/finance/charge-form.tsx`
- `src/components/finance/charge-details.tsx`
- `src/components/finance/transactions.tsx`
- `src/components/finance/packages.tsx`
- `src/components/finance/payouts.tsx`
- `src/components/finance/integrations.tsx`
- `src/app/(workspace)/workspace/{financeiro,medico,recepcao}/financeiro/[[...segments]]/page.tsx` (três adaptadores)
- `src/app/portal/paciente/financeiro/[[...segments]]/page.tsx`
- `tests/e2e/finance.spec.ts`
- `docs/finance-module.md`

### Modificados

- `src/lib/clinic/types.ts`, `fixtures.ts`, `operations.ts`, `patients.ts`
- `src/components/providers/clinic-data-provider.tsx`
- `src/lib/modules.ts`
- `src/components/ui/data-table.tsx`, `data-table.module.css`, `badge.tsx`, `tooltip.tsx`
- `src/app/globals.css`
- `src/components/dashboard/role-dashboard.tsx`, `clinic-dashboard.tsx`
- `src/components/layout/portal-shell.tsx`
- `src/components/patients/patient-profile.tsx`
- `src/components/scheduling/appointment-panel.tsx`
- `src/components/clinical/encounter-editor.tsx` (somente link administrativo de cobrança)
- `tests/e2e/clinic.spec.ts`, `clinical.spec.ts`, `demo.spec.ts`
- `README.md`, `docs/product-brief.md`, `permissions.md`, `module-architecture.md`, `patients-module.md`

## Validação

Execução final em 30/10/2026, Windows, build local de produção:

| Verificação | Resultado |
|---|---|
| `npm.cmd run lint` | Aprovado, sem erros ou avisos do ESLint |
| `npx.cmd tsc --noEmit` | Aprovado, sem erros |
| `npm.cmd run build` | Aprovado; 165 páginas geradas |
| `npm.cmd run test:e2e` | **120 aprovados**, Chromium, cerca de 1,1 minuto |

Os executáveis `.cmd` rodam os mesmos scripts solicitados, evitando o bloqueio
local a scripts PowerShell `.ps1`. O build/start mantém o aviso não bloqueante de
um `package-lock.json` externo em `Documents/Dev`, ignorado pelo Next.js. Esse
arquivo externo não foi alterado.

São 89 cenários de regressão e 31 financeiros, incluindo testes de domínio:
login, dashboard e indicadores, criação/revisão/edição, duplicidade, busca,
filtros, ordenação/paginação e CSV, quatro formas de pagamento, falha/cancelamento,
recibo fictício, conferência/ajuste/conciliação, reembolso, pacotes e uso manual,
rateio/repasse e bloqueios, portal próprio, restrição de recepção/profissional,
migração, isolamento e restauração. Foram exercitados centavos residuais,
parcelas com dias 30/31 e identificação financeira sem agendamento.

Os testes financeiros de responsividade cobrem 1920 × 1080, 1440 × 900,
1280 × 800, 768 × 1024, 390 × 844 e 375 × 812 nos temas claro e escuro,
verificando dashboard, cobranças, formulário, pacotes, repasses e portal.
Incluem geometria das células, ausência de overflow horizontal da página e
tooltip por foco/Escape. A regressão anterior também cobre 320 px, drawers,
contenção/retorno de foco, navegação por teclado e movimento reduzido.

Capturas: `test-results/finance-charges-*.png` e `finance-dashboard-*.png`.
Foram inspecionadas capturas representativas de desktop e mobile, incluindo
dashboard e filtros/tabela. Artefatos locais são ignorados pelo Git e recriados
pela suíte. Não houve erros de console/execução/hidratação nos cenários
monitorados. Não foi realizada auditoria completa de WCAG ou teste com leitor
de tela, Safari, Firefox ou dispositivos físicos.

Correções encontradas durante a validação: formulário administrativo deixou de
ser montado no portal; a navegação do portal passou a quebrar linha com o novo
item; tooltip mantém posição quando o foco provoca rolagem; fichas financeiras
incluem pacientes com cobrança avulsa; relatórios não misturam competência de
repasse fixa com o período financeiro escolhido.

## Limitações e próximo módulo

Sem gateway, banco, notificações de cobrança, documentos fiscais, juros/multa,
tributação, reembolso parcial, transferência de repasse, assinatura ou backend.
Recibos e pagamentos são fictícios. O histórico não é uma auditoria inviolável.
O protótipo não deve receber dados reais.

Próximo módulo recomendado: **Documentos e comunicação administrativa**,
reutilizando vínculo, finalidade, disponibilidade e histórico existentes para
organizar comprovantes e solicitações. Validar antes os fluxos de caixa/recepção
com usuários; projetar autorização no servidor, concorrência, reconciliação e
isolamento por organização antes de qualquer integração financeira real.

Não houve push, commit ou deploy.
