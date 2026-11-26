# Validação pós-deploy — Fluxora

Data: 30/10/2026 (America/Sao_Paulo). URL auditada: https://fluxora-alpha.vercel.app.

## Resultado e correção

Os quatro cards funcionam na versão pública. `/demo/financeiro` responde 404,
mas não faz parte da navegação do produto. O seletor usa os destinos de
`src/lib/demo-auth.ts`; não há referência ao endereço incorreto em `src`.
O destino financeiro é `/workspace/financeiro`, e o módulo de cobranças fica
em `/workspace/financeiro/financeiro/cobrancas`. Ambos respondem 200.
Não foi criada uma rota alternativa, redirecionamento ou estrutura duplicada.

A única mudança de comportamento é no formulário de login: mensagens nativas
para e-mail obrigatório/inválido e senha obrigatória passam a ser explícitas em
português. `required`, `type="email"`, rótulos e foco nativo continuam presentes.
Os erros de credenciais permanecem em `role="alert"`. Editar um campo limpa sua
validade personalizada; “Preencher” também limpa as duas mensagens, evitando
que um erro antigo bloqueie o login com a conta visitante.

Essa correção foi validada **somente localmente**. A URL pública permanece com
a versão anterior, cujas mensagens nativas dependem do idioma do navegador.
Não foram alteradas todas as validações nativas de todos os formulários.

## Verificações na URL pública

Login pelo formulário real, sem injetar perfil ou sessão:

| Conta fictícia | Destino confirmado | Recarga |
| --- | --- | --- |
| Visitante | `/demo` | OK |
| Médico | `/workspace/medico` | OK |
| Recepção | `/workspace/recepcao` | OK |
| Financeiro | `/workspace/financeiro` | OK |
| Paciente | `/portal/paciente` | OK |

- Os quatro cards selecionam Médico, Recepção, Financeiro e Paciente, e permitem
  voltar pelo link de troca de experiência. Reinício e isolamento entre abas
  também foram exercitados.
- Credenciais inválidas mantêm a entrada e apresentam erro em português.
- Links oferecidos pelos cinco perfis foram requisitados, sem respostas 404.
- Recepção, Financeiro e Paciente não abrem atendimento clínico nem gestão de
  permissões por URL direta. A restrição clínica permanece após recarga.
- Financeiro e Paciente não abrem agenda/cadastro da recepção; Recepção não abre
  o portal de Ana pela simples alteração da URL.
- Sidebar recolhível, tooltip por foco, drawer de agendamento por teclado,
  contenção e retorno de foco, Escape, botão de fechar e overlay passaram.
- Temas claro, escuro e sistema, persistência e movimento reduzido passaram.
- Em 390 px, menu móvel abre e fecha com Escape, retornando foco ao acionador.
  O diálogo de tarefa abre e fecha nos três tamanhos.

Matriz pública em Chromium, viewports **1440×900, 768×900 e 390×900**:

| Experiência | URLs abertas diretamente e recarregadas |
| --- | --- |
| Médico | `/workspace/medico`, `/agenda`, `/pacientes`, `/atendimentos/apt-002`, `/projetos/project-centro`, `/configuracoes/permissoes` |
| Recepção | `/workspace/recepcao`, `/agenda`, `/pacientes` |
| Financeiro | `/workspace/financeiro`, `/financeiro/cobrancas`, `/pacientes`, `/projetos` |
| Paciente | `/portal/paciente`, `/consultas`, `/financeiro` |

Na tabela, os sufixos são relativos à raiz da experiência da própria linha.
Foram verificadas renderização do título, resposta HTTP 200, ausência de
overflow horizontal da página e ausência de erros de console/JavaScript nos
percursos instrumentados. São 16 URLs por tamanho, com recarga em cada uma.
Capturas dessas telas são geradas em `test-results-public/`.

## Verificações locais

- Resultado: **200 testes aprovados** na suíte completa (2,8 minutos).
  Após concluir os testes adicionais, a versão final de `post-deploy.spec.ts`
  passou também em uma execução local dedicada: **6/6** (16,1 segundos),
  incluindo menu móvel, diálogo de tarefa, restrições e validação em português.
  A execução pública consolidada teve **20 testes aprovados**, sem falhas,
  retries ou testes instáveis (42,6 segundos). Evidência bruta dessa execução:
  `test-results-public/run.log` (resumo e relatório JSON).
- Build otimizado com `npm run build`, lint com `npm run lint` e TypeScript com
  `npx tsc --noEmit`.
- Suíte de regressão com `npm run test:e2e`, usando `next start` em
  `http://127.0.0.1:3100`, sem confundir esse servidor com a URL pública.
- Regressões de agenda, cadastro, portal, atendimento, financeiro, projetos e
  administração, incluindo mutações sintéticas, persistência, permissões de UX,
  falhas de armazenamento, acessibilidade por teclado e layouts claro/escuro.
- Novo teste do login: mensagens em português em navegador com idioma padrão,
  foco no campo inválido e recuperação pelo botão “Preencher”.

## Reprodução e limites

```powershell
npx playwright test --config playwright.public.config.ts --output test-results-public
npm run lint
npx tsc --noEmit
npm run build
npm run test:e2e
```

A configuração pública não inicia servidor local e seleciona apenas testes
compatíveis com o host público; exclui o teste da correção ainda não publicada.
A configuração local continua executando os testes contra o build local.

Os testes públicos usam exclusivamente contas e registros sintéticos e estado
da própria aba. A autenticação continua simulada: as restrições confirmadas são
de apresentação/operações locais, não segurança de servidor ou RBAC real.

Viewport em Chromium não equivale a teste em aparelho físico/Safari/Firefox.
As verificações de acessibilidade por teclado e validação nativa não constituem
certificação integral WCAG nem teste com leitor de tela. Ausência de erros nos
percursos testados não garante cobertura de todas as combinações de dados.
Mutações completas de atendimento, pagamentos, cadastros e gestão foram
regredidas localmente; a matriz pública cobre acesso, navegação e interações
descritas acima. A alteração permanece para revisão, sem commit, push ou deploy.
