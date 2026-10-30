# Prompt 04 — Gestão de Pacientes

Este documento registra a entrega do Prompt 04. A correção visual da listagem e
a evolução de registros/documentos clínicos demonstrativos estão em `prompt-05.md`.
O schema atual é v7 (Prompt 09, `admin-module.md`); a descrição original de v2 abaixo é histórica.

## Entrega e rotas

O módulo evolui as rotas de pacientes existentes. Não há segunda listagem nem
nova base de pacientes por experiência.

| Experiência | Rotas disponíveis |
|---|---|
| Recepção | `/workspace/recepcao/pacientes`, `/novo`, `/[patientId]`, `/[patientId]/editar` sob essa base |
| Médica | `/workspace/medico/pacientes`, mesmas subrotas de novo, ficha e edição |
| Financeiro | `/workspace/financeiro/pacientes` e `/[patientId]`, somente consulta mínima |
| Paciente | `/portal/paciente/cadastro`, sempre a ficha de Ana Martins |

As páginas e metadata continuam no App Router. Parâmetros dinâmicos usam a API
assíncrona atual do Next e Suspense. Fichas criadas apenas na sessão são resolvidas
no cliente, sem depender da lista de IDs pré-renderizados no build.

## Funcionalidades

- Tabela semântica com nome/ID, contato, cadastro, situação e indicação de consulta
  futura. Busca por nome, ID, telefone com ou sem máscara e e-mail; filtros de
  situação/consulta futura; ordenação por nome ou data de cadastro; seis itens por
  página; estados de carregamento e vazio com limpeza de filtros.
- Linhas selecionáveis por ponteiro e links acessíveis pelo teclado. No celular,
  as mesmas informações são apresentadas em cards, sem rolagem horizontal.
- Cadastro e edição com React Hook Form, Zod e seu resolver. Não foi adicionado
  TanStack Table: a tabela de pequeno volume não exige essa dependência.
- Duas etapas: identificação/contatos e informações administrativas. Nome,
  nascimento e telefone são obrigatórios; e-mail, endereço e emergência são
  opcionais. Menores de 18 anos exigem nome e telefone do responsável legal.
- ID interno automático, situação ativo/inativo, indicação de alterações não
  salvas, erros junto aos campos e descrições acessíveis, feedback de salvamento
  e toasts que permanecem durante a navegação.
- Rascunho por experiência e paciente, preservado entre etapas e recarregamentos.
  Ao sair por links há confirmação; o navegador também recebe `beforeunload`.
  O rascunho continua na aba quando a saída é confirmada, e pode ser descartado
  explicitamente. O rascunho é associado à versão do cadastro e não é reaplicado
  automaticamente sobre uma atualização posterior desse registro.
- Ficha com nome, ID, idade na referência do cenário, situação, ações e abas.
  Resumo traz próxima consulta, histórico recente, profissionais relacionados e
  informações administrativas. Consultas apresentam ordem cronológica, detalhes
  e links para o dia correspondente da Agenda.
- Documentos administrativos: resumo cadastral e orientações de chegada com
  prévia em drawer acessível. Anexos/envio são explicitamente indisponíveis.
  Nenhum documento clínico, receita ou documento de identidade foi produzido.
- Histórico cadastral registra ator demonstrativo, data e campos modificados,
  sem armazenar cópias de valores anteriores. Não é trilha de auditoria de segurança.
- Ana pode registrar uma solicitação local de mudança de telefone/e-mail/endereço.
  A equipe consulta e aplica os contatos após análise. Não há envio de mensagens.

## Validação dos dados

Todos os personagens, nascimentos, responsáveis e contatos são sintéticos. Não
foram alteradas as cinco contas públicas de acesso e não foi adicionado CPF.
Telefones usam DDD `00` e 10/11 dígitos; e-mails, quando informados, precisam ser
válidos e terminar em `.example`. São restrições intencionais de um protótipo sem
contatos operacionais. Endereços e observações devem ser apenas cenográficos e
administrativos. O formulário orienta a não incluir conteúdo clínico.

O nascimento precisa ser válido, a partir de 1900 e sem ser futuro ao cenário de
29/10/2026. A idade é calculada nessa referência, que permanece no aviso global.
Nome e sobrenome são exigidos. Emergência e responsável precisam dos respectivos
pares nome/telefone quando preenchidos. Observações têm limite de 500 caracteres.

Possível duplicidade bloqueia a gravação quando há mesmo nome normalizado e
nascimento, mesmo nome e telefone ou mesmo e-mail. A mensagem informa o paciente
e o ID existente. Nomes ignoram diferenças de caixa, espaços e acentuação nessa
comparação. Não há junção automática nem criação de pacientes pelo formulário de
agendamento.

## Integração e persistência

O schema da sessão passou para a versão 2, adicionando `patients`,
`patientChanges` e `contactRequests`. A chave existente `fluxora-clinic-v1` foi
mantida por compatibilidade; o nome da chave não define a versão do conteúdo.
Sessões v1 são migradas em leitura, preservando agendamentos, IDs, situações e
atividades existentes. A próxima alteração salva o schema v2. Dados incompatíveis
continuam bloqueando escrita com alerta e reinício explícito.

Toda tela operacional consulta `data.patients`. As fixtures continuam apenas como
base inicial e fonte de IDs estáticos para pré-renderização. Novos cadastros ficam
imediatamente disponíveis no seletor da Agenda. Editar nome/contato atualiza ficha,
listagem, consultas, dashboards e portal pelo ID estável. Mensagens históricas de
atividades preservam o texto que foi registrado na ocasião.

Na ficha da recepção, “Agendar consulta” abre a primitiva de agendamento existente
com o paciente selecionado. Não há outro formulário de agendamento ou cópia do
paciente. A Agenda mantém suas regras de conflitos, expediente e situações.
Cadastros inativos não recebem novos agendamentos nem remarcações; o histórico e
as consultas já vinculadas são preservados. Reativar o cadastro libera novas ações.

Trocar de experiência preserva os dados da aba. Recarregar mantém as alterações.
Abas independentes continuam isoladas. Reiniciar restaura pacientes, agendamentos,
históricos e solicitações, e remove chaves `fluxora-patient-draft:*`. O tema é uma
preferência separada e permanece preservado.

## Permissões demonstrativas

| Perfil | Apresentação e ações |
|---|---|
| Médico proprietário | Cadastro e edição administrativos; consultas/profissionais relacionados e valores restritos ao vínculo profissional; aba clínica integrada no Prompt 05, sem acesso irrestrito |
| Secretária | Busca, cadastro, edição, fichas administrativas, consulta da agenda e agendamento a partir da ficha; sem abas clínicas e financeiras individuais |
| Financeiro | Identificação, situação, telefone/e-mail e valores necessários à cobrança, para pacientes com vínculo de agendamento; sem criação, edição, nascimento, emergência, responsável, notas, documentos ou consultas detalhadas |
| Paciente | Ficha fixa de Ana Martins, dados/consultas/documentos administrativos/valores próprios e solicitação de contatos; sem listagem de outras pessoas ou edição direta |
| Visitante | Alterna entre as quatro experiências com os mesmos dados sintéticos da aba |

O cadastro do proprietário não concede autorização clínica. O Prompt 05 acrescenta
registros exclusivamente sintéticos por vínculo; consulte `prompt-05.md`. As rotas continuam públicas e
o dataset está no cliente; estas regras de apresentação **não são segurança de
produção, autenticação ou RBAC**. A própria conta de login não é alterada quando
o nome de Ana é editado no cadastro.

## Arquivos criados e modificados

| Grupo | Arquivos |
|---|---|
| Novos componentes | `src/components/patients/patient-list.tsx`, `patient-form.tsx`, `patient-profile.tsx`, `patient-route.tsx` |
| Novo domínio | `src/lib/clinic/patients.ts` |
| Dados e estado | `src/lib/clinic/types.ts`, `fixtures.ts`, `operations.ts`, `selectors.ts`, `storage.ts`; `src/components/providers/clinic-data-provider.tsx` |
| Integração da Agenda | `src/components/scheduling/agenda.tsx`, `appointment-form.tsx`, `appointment-panel.tsx`, `appointment-list.tsx`, `patient-details.tsx`, `patient-directory.tsx` (compatibilidade com a nova listagem) |
| Novas rotas | `src/app/(workspace)/workspace/{recepcao,medico}/pacientes/novo/page.tsx`, `.../pacientes/[patientId]/page.tsx`, `.../pacientes/[patientId]/editar/page.tsx` (6 páginas); `src/app/(workspace)/workspace/financeiro/pacientes/page.tsx` e `.../[patientId]/page.tsx`; `src/app/portal/paciente/cadastro/page.tsx` |
| Navegação e dashboard | `src/components/layout/workspace-navigation.tsx`, `portal-shell.tsx`; `src/components/dashboard/clinic-dashboard.tsx`; `src/lib/modules.ts` |
| Feedback e aparência | `src/components/ui/toast.tsx`, `src/app/layout.tsx`, `src/app/globals.css` |
| Dependências | `package.json`, `package-lock.json`: React Hook Form, Zod e `@hookform/resolvers` |
| Testes | `tests/e2e/patients.spec.ts`; `tests/e2e/clinic.spec.ts` adaptado para a navegação à ficha completa |
| Documentação | `README.md`, `docs/product-brief.md`, `permissions.md`, `module-architecture.md`, `clinic-aurora.md` (nota histórica) e este arquivo |

Os arquivos de contas, ThemeToggle, componentes básicos e recursos anteriores da
Agenda foram preservados. Não houve push, commit ou deploy.

## Problemas resolvidos

- O diretório fixo não admitia novos pacientes nem atualizações relacionadas:
  pacientes agora fazem parte da mesma sessão validada dos agendamentos.
- Validadores e seletores ainda dependiam apenas dos IDs/nomes das fixtures:
  agora usam a coleção da sessão, mantendo os vínculos ao editar.
- A ficha anterior era apenas um drawer de consulta: agora há páginas completas,
  rotas novas/edição e pré-seleção de paciente ao agendar.
- Links da ficha para o calendário agora carregam a data da consulta.
- Dados de recepção/médica, paciente e financeiro possuem projeções explícitas;
  contexto de perfil também é propagado aos painéis de agendamento da ficha.
- A mudança de schema não descarta alterações já feitas na Agenda.
- Erros de quota/armazenamento não exibem salvamento falso nem limpam entradas.

## Validação executada em 30/10/2026

| Comando | Resultado |
|---|---|
| `npm.cmd run lint` | Aprovado, sem avisos de lint |
| `npx.cmd tsc --noEmit` | Aprovado |
| `npm.cmd run build` | Aprovado, novas rotas estáticas/dinâmicas incluídas |
| `npm.cmd run test:e2e` | **58 aprovados**; execução final em 28,7 s, Chromium |

Os testes incluem a regressão anterior de Agenda, os cinco logins, troca de
experiências, temas, foco/teclado, modais, movimentos reduzidos e isolamento de
sessão. Os cenários novos cobrem validação, menor/responsável, duplicidade,
rascunho/etapas/recarregamento, tabela/filtros/ordenação/paginação/vazio, criação,
ficha, agendamento pré-selecionado, edição refletida na Agenda/dashboard/portal,
histórico cadastral, reset, permissões visuais, solicitação/aplicação de contatos,
documentos administrativos, navegação da Agenda, migração v1 e falha de escrita.

Listagem, ficha e formulário foram verificados em 1440, 1024, 768, 390 e 320 px,
sem overflow horizontal. Capturas de tabela/cards, ficha e formulário em light e
dark foram inspecionadas. Artefatos em `test-results/`, ignorados pelo Git.

O aviso não bloqueante do Next sobre um `package-lock.json` externo ao repositório
permanece. O lockfile externo não foi alterado. Os wrappers `.cmd` evitam a
política de scripts do PowerShell.

## Limites e próximos passos

- Sem backend, autenticação/RBAC reais, concorrência transacional, auditoria de
  segurança, pagamentos ou envio de e-mail. O prontuário e os documentos sintéticos
  locais foram acrescentados no Prompt 05; sem assinatura ou validade profissional.
- Duplicidades são bloqueadas, sem fluxo de fusão ou exceção. Solicitações de
  contato possuem análise/aplicação local, sem notificações externas ou workflow
  completo de recusa. Prévias são informativos administrativos, sem upload/download.
- A Agenda médica permanece de consulta conforme a etapa anterior. Agendamentos
  são operados pela recepção. Não há exclusão física de pacientes.
- Rascunhos não substituem controle de concorrência; alterações posteriores no
  cadastro invalidam a reaplicação automática de um rascunho antigo.
- Testes automatizados usam Chromium e emulação de viewport/toque. Não houve
  testes em aparelhos físicos, Safari/Firefox ou leitor de tela, nem certificação WCAG.
- Próximos passos: validar os fluxos com usuários, ampliar revisão de duplicidades
  e solicitações, definir ciclo de vida de documentos administrativos e planejar
  autorização contextual/isolamento no servidor antes de qualquer uso real.
