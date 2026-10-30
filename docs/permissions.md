# Perfis, permissões e limites do demo

## Matriz conceitual

| Área | Médico | Recepção | Financeiro | Paciente |
|---|---|---|---|---|
| Agenda | Atendimento autorizado | Operação administrativa | Não disponível | Próprios compromissos no portal |
| Cadastro administrativo | Conforme autorização | Permitido | Não disponível | Próprios dados básicos |
| Conteúdo clínico | Somente com autorização contextual | Não permitido | Não permitido | Somente informação própria liberada |
| Cobranças/relatórios | Conforme necessidade autorizada | Não disponível | Permitido | Somente valores próprios liberados |
| Gestão da organização | Ferramentas de gestão autorizadas | Não disponível | Não disponível | Não disponível |

Ser proprietário da clínica não concede acesso clínico irrestrito. Permissões de produção devem ser definidas por função, organização, finalidade e contexto, com auditoria e menor privilégio.

## O que o demo realmente faz

- As cinco contas e suas senhas são públicas, fictícias e hardcoded para demonstração.
- A interface valida e-mail/senha no cliente e direciona cada conta para uma rota.
- Perfil escolhido fica em `sessionStorage` da aba atual; limpar a sessão ou usar “Reiniciar demonstração” restaura o estado.
- A alternância de perfil serve apenas para explorar telas. As rotas continuam públicas; a área clínica aplica regras de apresentação e mutação no cliente, sem segurança de produção.
- Dashboards, agenda, fichas administrativas e portal usam a mesma base de registros sintéticos da Clínica Aurora.
- A recepção cria, edita, remarca, confirma, registra chegadas e cancela agendamentos na sessão. Pode buscar, criar e editar cadastros administrativos e analisar solicitações de contato. Não vê abas clínicas nem financeiras individuais.
- A médica consulta apenas sua agenda e o histórico administrativo dos próprios agendamentos na apresentação dessa experiência. A propriedade da clínica não libera a agenda clínica dos demais profissionais.
- A médica proprietária pode gerenciar cadastros administrativos. Seu login direto acessa somente os agendamentos e registros de Camila Nunes. Finalizados aceitam apenas retificações anexadas, preservando o texto original. A propriedade da clínica não concede acesso a Psicologia ou a outros profissionais.
- No modo de exploração escolhido em `/demo`, a experiência clínica permite selecionar um dos quatro profissionais sintéticos. A seleção é explícita e individual: agenda, indicadores, ficha, prontuário e mutações seguem o mesmo vínculo. Não existe opção de abrir todos os prontuários. Entrar diretamente pela conta médica encerra esse modo e retorna ao vínculo de Camila.
- Recepção, financeiro e paciente não podem ler ou alterar registros clínicos na interface, mesmo acessando diretamente uma URL médica. O portal apresenta apenas documentos próprios de Ana Martins que foram explicitamente revisados e disponibilizados; não expõe anotações internas ou registros de sessão.
- Salvar preserva rascunho; finalizar bloqueia edição e atualiza o agendamento; retificar acrescenta histórico; preparar documento não o disponibiliza. Assinar não está implementado. Nenhuma dessas ações constitui assinatura profissional.
- A conta paciente representa Ana Martins e apresenta apenas seus compromissos, histórico administrativo, dados cadastrais, documentos administrativos e valores próprios. Não possui listagem de outros pacientes nem edição direta. Solicita alteração de contatos em uma fila local para análise da equipe. Cancelamentos aparecem no histórico e saem dos próximos compromissos.
- Financeiro gerencia cobranças, pagamentos simulados, conferência/conciliação, pacotes, repasses e relatórios, sem acesso clínico. Sua listagem/ficha de pacientes limita-se a identificação, telefone/e-mail, situação e cobranças vinculadas; inclui pacientes com cobrança avulsa sem agendamento. Não há edição cadastral, nascimento, emergência, responsável ou notas clínicas nesse perfil.
- A médica proprietária/Camila possui gestão financeira administrativa. Outros profissionais em exploração consultam somente seus repasses, sem gestão de cobranças ou relatórios da clínica. Isso não amplia permissões clínicas.
- A recepção consulta situações de cobrança e informa pagamentos presenciais à vista, sem confirmá-los. Financeiro confere, ajusta com justificativa, confirma e concilia. Recepção não emite/cancela cobranças, não concede descontos e não acessa repasses ou relatórios administrativos.
- Ana Martins consulta e simula pagamento somente de suas cobranças; acessa seus recibos fictícios e pacotes. Parâmetros de URL não alteram a identidade do portal. Não acessa conciliação, emissão, ajustes ou relatórios.
- Emissão, vencimento, liquidação, confirmação e conciliação são estados distintos. Cancelar consulta não cancela silenciosamente uma cobrança; a pendência aparece para revisão administrativa. Regras e limites em `finance-module.md`.
- A navegação varia conforme a experiência da rota. A matriz de módulos em `src/lib/modules.ts` organiza visibilidade de UX e recursos planejados; ela não implementa autorização.
- Os registros sintéticos são armazenados em `sessionStorage`, com versão e validação de schema/relações. Reiniciar remove essas alterações e restaura as fixtures iniciais, inclusive os indicadores derivados.
- As cinco contas e senhas permanecem inalteradas. Alterar o nome de um paciente modifica apenas seu cadastro e as referências visuais, sem alterar a conta de acesso.
- Não existe autenticação real, RBAC, autorização clínica, proteção de dados sensíveis ou conexão com pagamentos.

Não utilizar o demo com dados reais de pacientes, credenciais reutilizadas ou expectativa de confidencialidade. Um sistema de produção requer controles no servidor; esconder elementos na interface não é autorização.

Os filtros e ações acima definem apenas apresentação de UX. As rotas continuam
públicas e todo o dataset sintético está no cliente; não há barreira de segurança
nem isolamento de dados sensíveis. O histórico de atividades é administrativo e
simulado, sem propriedades de auditoria de segurança ou prova de autoria.

## Projetos administrativos — Prompt 08

Camila gerencia projetos administrativos; gestores de projeto gerenciam o próprio escopo. Recepção, financeiro e profissionais consultam projetos compartilhados com seus setores ou identidades e atualizam tarefas próprias/autorizadas. Criação de projeto é restrita à administradora. Atribuir outras pessoas, editar participantes e configurar rotinas exige gestão do projeto. Paciente não acessa o módulo. Visitante deve selecionar um colaborador em `/demo`; alternância e restauração preservam a arquitetura por aba.

Validações de ator e vínculos existem nas operações locais, além da apresentação. São permissões demonstrativas, sem segurança de produção. Nenhuma atribuição ou conclusão administrativa amplia acesso clínico ou modifica um atendimento. Regras completas em `projects-module.md`.

## Configuração demonstrativa — Prompt 09

A matriz administrativa pode restringir ações do perfil dentro dos limites originais. Escopos assistenciais e identidade do paciente não são ampliáveis; `admin.manage` permanece exclusivo da proprietária original. As regras orientam menus e operações locais, sem representar segurança de produção. Unidades autorizadas vinculam contas ao catálogo. Detalhes em [admin-module.md](admin-module.md).

## Auditoria final — Prompt 10

As rotas de Agenda e Pacientes verificam capacidade e compatibilidade da experiência ativa; prévias públicas de visitante continuam explícitas. O Portal aceita paciente ou prévia de visitante. Sair encerra a sessão de interface sem apagar o cenário sintético e bloqueia gravações até novo login/seleção de experiência. Essas regras continuam locais e inspecionáveis, sem segurança de produção. Inventário e validação consolidados em `final-audit.md` e `final-report.md`.
