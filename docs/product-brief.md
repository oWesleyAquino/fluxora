# Brief do produto Fluxora

## Visão

Fluxora é uma plataforma modular para clínicas médicas, psicologia, fisioterapia, nutrição e outros serviços de saúde. Ela organiza o trabalho de cada perfil sem reduzir o cuidado a um processo comercial.

## Pessoas e experiências

- **Médico:** visão de atendimentos e ferramentas de gestão; acesso clínico deve ser autorizado por contexto e finalidade. Ser proprietário não concede acesso clínico irrestrito.
- **Recepção:** agenda e cadastros administrativos, sem acesso ao conteúdo clínico.
- **Financeiro:** cobranças e relatórios financeiros, sem acesso a conteúdo clínico.
- **Paciente:** apenas a própria experiência de portal.
- **Visitante:** escolhe uma das quatro experiências demonstrativas em `/demo`.

## Escopo desta etapa

- Login demonstrativo em `/login`, com validação local e preenchimento rápido da conta visitante.
- Seletor de experiências em `/demo`.
- Clínica Aurora: medicina, fisioterapia, psicologia e nutrição, com diretórios sintéticos de profissionais, pacientes, salas e serviços.
- Dashboards por perfil, com indicadores derivados dos mesmos registros da agenda, workspace para equipe e portal de Ana Martins.
- Alternância entre temas claro e escuro, navegação de workspace recolhível e estados claros para recursos não implementados.
- Agenda diária/semanal da recepção: criação, edição, remarcação, confirmação, chegada e cancelamento administrativos apenas na sessão demonstrativa, com validações de funcionamento e conflitos.
- Agenda de Camila Nunes para consulta. Gestão de pacientes com listagem, cadastro em duas etapas, edição administrativa e ficha em abas, integrada aos mesmos agendamentos.
- Cadastro com nome, nascimento, idade calculada na referência do cenário, telefone, e-mail opcional, endereço opcional, contato de emergência, responsável legal quando aplicável e observações administrativas. Sem CPF ou conteúdo clínico.
- Médica e recepção gerenciam dados administrativos; financeiro consulta identificação/contatos para cobrança; Ana Martins consulta sua ficha e solicita atualização de contatos, sujeita à análise local pela equipe.
- Documentos administrativos mantêm prévia informativa. Atendimento e prontuário demonstrativos têm modelos próprios para Medicina, Psicologia, Fisioterapia e Nutrição, rascunhos, revisão, finalização e retificação. Formulários não validados para prática clínica, com conteúdo exclusivamente sintético.
- Documentos vinculados a registros finalizados podem ser preparados, revisados e disponibilizados explicitamente ao paciente. São fictícios, sem assinatura ou validade clínica.
- Financeiro inclui cobranças, parcelas, pagamentos simulados, conciliação, pacotes, repasses e relatórios derivados dos mesmos registros financeiros. Novas consultas não geram cobrança automaticamente. Nenhum pagamento real é processado. Detalhes em `docs/finance-module.md`.

## Contas públicas do demo

Estas contas são deliberadamente públicas, fictícias e sem valor de segurança:

| Perfil | E-mail | Senha | Destino |
|---|---|---|---|
| Visitante | `visitante@crmfluxora.com` | `visita123` | `/demo` |
| Médico | `medico@crmfluxora.com` | `medico123` | `/workspace/medico` |
| Recepção | `secretaria@crmfluxora.com` | `secretaria123` | `/workspace/recepcao` |
| Financeiro | `financeiro@crmfluxora.com` | `financeiro123` | `/workspace/financeiro` |
| Paciente | `paciente@crmfluxora.com` | `paciente123` | `/portal/paciente` |

## Segurança e limitações

- A autenticação é apenas uma simulação de interface, validada no cliente. As credenciais ficam no código e podem ser inspecionadas.
- A seleção de perfil não aplica autorização. Rotas e perfis não substituem autenticação, RBAC, controles de acesso a prontuários ou proteção de dados em produção.
- O perfil e os registros administrativos sintéticos ficam em `sessionStorage` por aba. Não há sincronização com servidor nem entre abas independentes.
- Todo texto, agenda, pessoa, quantidade e valor exibido é fictício. Não inserir dados reais ou sensíveis.
- As alterações afetam apenas a base sintética da aba. Uma ação não implementada permanece indisponível e claramente identificada.
- O botão de reinício remove as alterações administrativas da sessão, restaura a base inicial e retorna à seleção de perfis.
- Pacientes, agendamentos, histórico cadastral e solicitações usam uma base única versionada. Rascunhos são preservados na aba entre as etapas e limpos ao restaurar a demonstração.
- Esta etapa não configura backend, persistência de produção, auditoria de segurança, consentimento, pagamentos reais, envio de mensagens ou implantação.

## Cenário e personagens

O cenário usa 29/10/2026 às 09:00, em `America/Sao_Paulo`, como referência fixa e
visível. “Hoje” retorna a essa data. Consultas de 26/10 a 30/10 compõem o histórico
e a agenda inicial. A referência não é o relógio real do navegador.

Clínica, profissionais e pacientes são personagens sintéticos. Os nomes não
representam pessoas identificadas, profissionais habilitados ou vínculo com uma
clínica real. Não há CRM, CPF, registro profissional, foto pessoal, diagnóstico,
prescrição ou documento com validade profissional. Contatos `.example` e telefones
com DDD `00` são não operacionais. Detalhes em `docs/clinic-aurora.md`.

## Critérios de evolução

Antes de qualquer uso real, definir modelo de domínio por especialidade, autorização contextual e auditável, autenticação segura, isolamento de dados por organização, políticas de privacidade, retenção, acessibilidade testada e fluxos de recuperação/erro.

## Projetos e tarefas — Prompt 08

O módulo administrativo está disponível nos três workspaces, com visão geral, projetos, tarefas próprias, Kanban/lista, colaboração e rotinas de geração manual. Responsáveis reutilizam as identidades existentes. Participar de projeto não concede acesso clínico. Schema compartilhado v6, sem backend ou envio externo. Detalhes em `projects-module.md`.

## Gestão organizacional — Prompt 09

A Clínica Aurora agora oferece gestão demonstrativa de organização, equipe, unidades, recursos, catálogo de serviços, horários, bloqueios e permissões. As alterações utilizam a sessão compartilhada e preservam históricos. Consulte [admin-module.md](admin-module.md).
