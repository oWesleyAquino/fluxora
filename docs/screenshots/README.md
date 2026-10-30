# Capturas do Fluxora

Capturas reais do build local, geradas por `tests/e2e/final-audit.spec.ts`, com dados sintéticos restaurados por contexto de navegador. Não são mockups nem evidência de uso real em clínica.

| Interface | Desktop claro · 1440×900 | Mobile escuro · 390×844 |
|---|---|---|
| Painel médico | [Abrir](painel-1440-light.png) | [Abrir](painel-390-dark.png) |
| Pacientes | [Abrir](pacientes-1440-light.png) | [Abrir](pacientes-390-dark.png) |
| Kanban | [Abrir](kanban-1440-light.png) | [Abrir](kanban-390-dark.png) |
| Gestão da clínica | [Abrir](gestao-1440-light.png) | [Abrir](gestao-390-dark.png) |
| Portal do paciente | [Abrir](portal-1440-light.png) | [Abrir](portal-390-dark.png) |

As imagens são de página inteira e podem ter altura maior que o viewport indicado. Elementos fixos aparecem na posição do viewport inicial durante a captura. Os testes verificam os dois temas nas sete resoluções; esta pasta preserva uma seleção para o portfólio.

## Refinamento UX/UI posterior

- `ux-before/`: seis capturas preservadas da auditoria anterior (painel, gestão e Kanban; desktop claro/mobile escuro).
- `ux-after/`: dez capturas da revisão consolidada, geradas por `tests/e2e/ux-refinement.spec.ts`: painel, navegação administrativa, cobranças, agenda e tarefas em 1440×900 claro e 390×844 escuro.

As comparações ilustram hierarquia/interação e estados; não representam pesquisa com usuários nem prova de conformidade de acessibilidade. Detalhes em [ux-refinement.md](../ux-refinement.md).
