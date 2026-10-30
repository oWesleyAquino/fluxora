# Portal do Paciente — Prompt 07

## Entrega

O portal preserva a base `/portal/paciente`, o vínculo estável `pat-ana` e as cinco contas públicas. `/portal` redireciona para essa base; não há cópias dos módulos nem rotas paralelas de pagamento.

| Página | Rota |
|---|---|
| Resumo pessoal | `/portal/paciente` |
| Consultas, filtros e histórico | `/portal/paciente/consultas` |
| Detalhes, reagendamento e cancelamento | `/portal/paciente/consultas/[id]` |
| Agendamento em cinco etapas | `/portal/paciente/agendar` |
| Documentos, filtros e envio sintético | `/portal/paciente/documentos` |
| Prévia e download | `/portal/paciente/documentos/[id]` |
| Cobranças, detalhes, recibos e pacotes | `/portal/paciente/financeiro` e subrotas existentes |
| Cadastro e preferências | `/portal/paciente/cadastro` |
| Atualizações com ações contextuais | `/portal/paciente/notificacoes` |

## Integração e regras

- Agenda única: `Appointment`, `saveAppointment`, `validateAppointment`, `appointmentConflict` e `availableSlots`. Consultas solicitadas reservam o intervalo e têm situação própria; a recepção confirma o mesmo ID. O profissional vê esse registro na própria agenda; solicitações não podem iniciar atendimento.
- Todo envio do portal requer aprovação administrativa. Reagendamento preserva serviço/profissional e substitui o horário anterior por uma solicitação. Revisão explica esse efeito antes da confirmação.
- Alterações de agendadas/confirmadas exigem 24 horas de antecedência em relação ao cenário fixo de 29/10/2026 às 09:00. Solicitações futuras podem ser desfeitas imediatamente. Encerrados, registros com atendimento ou pagamentos informados/confirmados exigem contato com a recepção.
- Não há cancelamento automático de cobrança ao cancelar consulta. O financeiro mantém sua política de revisão administrativa.
- Documentos clínicos só aparecem com revisão e liberação explícitas. Consulta de ID alheio, inexistente ou retirado apresenta indisponibilidade e não expõe o conteúdo. Notas internas não são projetadas no portal.
- Download é `.txt` com identificação própria de documento fictício, sem validade clínica/profissional, paciente sintético e vínculo. Não há PDF, assinatura ou interpretação de exames.
- Upload aceita exclusivamente texto sintético `.txt` (até 20 KB/10.000 caracteres), exige consulta própria e confirmação de conteúdo fictício. A área documental do profissional correspondente permite consultá-lo, sem revisão clínica automática.
- Financeiro reaproveitado integralmente: Pix/cartão/boleto sem dados bancários reais, confirmação/falha/tentativa cancelada e valor informado para análise. Recibos sem validade fiscal; pagamentos e saldos são os mesmos da equipe.
- Identidade do cadastro não pode ser alterada pelo paciente. Contatos são solicitados e aplicados pela recepção na ficha única. Preferências locais incluem canal, atualizações e ocultação dos valores no resumo; não constituem consentimento ou proteção de dados.
- Notificações são derivadas dos commits compartilhados, sem conteúdo clínico nos resumos, com leitura persistida e links contextuais. Preferências de consultas/financeiro afetam novas notificações, sem apagar histórico. Nenhuma mensagem externa é enviada.

## Persistência e perfis

Schema versão 5 na chave existente `fluxora-clinic-v1`. Migração incremental v1→v2→v3→v4→v5 preserva IDs e registros anteriores. Uploads, notificações, preferências e módulos usam uma gravação compartilhada; falha de armazenamento não retorna sucesso. Reinício restaura o cenário inteiro. Abas independentes permanecem isoladas.

A conta `paciente@crmfluxora.com` / `paciente123` representa Ana Martins. Trocar experiência em `/demo` preserva alterações na mesma aba; visitante explora o mesmo paciente sintético. Não há autenticação, RBAC ou isolamento de segurança; todo dataset continua público no cliente. Filtros e validações são regras de apresentação/mutação demonstrativas.

## Arquivos

- Rotas em `src/app/portal/`: entrada, layout, resumo, consultas/lista/detalhes, agendar, documentos/lista/detalhes, cadastro e notificações; financeiro existente reutilizado.
- `src/components/portal/`: `dashboard.tsx`, `booking.tsx`, `consultations.tsx`, `documents.tsx`, `preferences.tsx`, `shared.tsx`, `portal.module.css`.
- `src/components/layout/portal-shell.tsx`: navegação simples, salto para conteúdo, navegação inferior de quatro destinos e aviso de falha compartilhada.
- `src/lib/portal/`: operações, contratos, seed, validação e geração de notificações.
- Integrações existentes em `clinic/types.ts`, `fixtures.ts`, `operations.ts`, `selectors.ts`, `clinical.ts`, provider compartilhado e ações da Agenda preservadas; `clinical-documents.tsx` ampliado para consultar anexos do paciente no vínculo correto.
- `tests/e2e/portal.spec.ts`; testes clínicos atualizados para página de documento e schema v5.

## Validação e limites

Resultados finais registrados após a execução abaixo. A suíte usa Chromium e produção local, sem backend ou serviço externo. Verificações de viewport/teclado não equivalem a certificação WCAG 2.2 AA ou testes em leitor de tela/dispositivo físico.

O relógio do cenário é fixo: não é permitido concluir uma consulta futura. Para demonstrar atendimento, use um horário elegível da base ou o intervalo atual após liberar conflitos pelas ações administrativas. O teste de domínio exercita solicitação→confirmação→atendimento→liberação documental com um único ID.

Próximos passos: validar linguagem e tarefas com pacientes, auditar tecnologias assistivas/contraste, evoluir disponibilidade individual e políticas administrativas. Antes de qualquer uso real, projetar backend, autenticação/autorização no servidor, isolamento organizacional, concorrência e governança documental. Essas capacidades não foram implementadas nesta etapa. Sem push ou publicação.

## Resultado final — 30/10/2026

| Comando executado | Resultado |
|---|---|
| `npm.cmd run lint` | Aprovado, sem erros ou avisos |
| `npx.cmd tsc --noEmit` | Aprovado |
| `npm.cmd run build` | Aprovado; 171 páginas geradas |
| `npm.cmd run test:e2e` | **129 aprovados em 1,2 minuto**, Chromium, build de produção |

Os wrappers `.cmd` executam os scripts solicitados no PowerShell. A suíte clínica/portal também passou separadamente com 28 testes. A execução geral final ocorreu após as correções e a inclusão da navegação secundária mobile.

Cobertura efetivamente executada: cinco logins, troca de experiências e isolamento de abas, próxima visita/histórico, solicitação/reagendamento/cancelamento, confirmação na recepção, atualização de agendas, ciclo de atendimento e liberação de documento, download com identificação fictícia, upload, vínculos/IDs alheios, cobranças próprias, simulação de Pix/cartão/boleto, falha/tentativa cancelada e conferência, recibos/pacotes, solicitação de contatos aplicada pela recepção, notificações/lidas, preferências, teclado, modais, temas, movimento reduzido, armazenamento bloqueado/corrompido, quota e persistência. Capturas representativas desktop e mobile escuro foram inspecionadas visualmente.

Correções encontradas durante validação: limite de Suspense para prerenderização das novas rotas dinâmicas no Next 16.4; nomes acessíveis/textos; visibilidade das demais consultas futuras; teste legado de documento adaptado à página própria e ao main ativo; expectativa de migração atualizada para schema v5. O aviso sobre lockfile externo ignorado pelo Next permaneceu não bloqueante; nenhum arquivo externo foi alterado.
