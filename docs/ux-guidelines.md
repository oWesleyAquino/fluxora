# Diretrizes de UX

## Princípios

1. **Experiência por perfil:** apresente somente tarefas e informações pertinentes ao contexto de trabalho e autorização da pessoa.
2. **Ações frequentes à mão:** reduza passos para tarefas seguras e recorrentes; mantenha ações indisponíveis claramente distinguíveis.
3. **Consistência:** mantenha termos, padrões de navegação, feedback e componentes previsíveis entre módulos.
4. **Prevenção de erros:** use rótulos explícitos, confirmação proporcional ao risco e não dependa apenas de cor ou memória.
5. **Estados claros:** carregamento, vazio, sucesso, erro e indisponibilidade devem explicar o que aconteceu e o próximo passo possível.
6. **Acessibilidade:** atender WCAG 2.2 AA, foco visível, ordem lógica de teclado, alvos utilizáveis, rótulos acessíveis e contraste adequado.
7. **Responsividade:** priorizar leitura e tarefas no mobile; workspace adapta a navegação sem perder contexto.
8. **Privacidade desde a concepção:** mostrar somente o necessário, evitar exposição em notificações e separar dados clínicos de tarefas administrativas.
9. **UX precede UI:** validar tarefa, perfil, risco e linguagem antes de escolher o componente visual.

## Linguagem e interação

- Use português claro, frases curtas e rótulos orientados à tarefa.
- Não use linguagem de CRM, vendas, aquisição, lead, conversão ou funil para descrever pacientes e cuidado.
- Não confunda conteúdo de demonstração com dados reais.
- Uma ação indisponível deve ser desabilitada e identificada no próprio contexto; não simule navegação ou sucesso.
- Mensagens de erro informam o problema e uma correção possível, sem apagar entradas úteis.
- Estados vazios devem orientar a próxima ação real, sem inventar registros.
- Respeite `prefers-reduced-motion`; animação não pode ser a única forma de feedback.

## Estrutura

- **Workspace:** navegação lateral recolhível, cabeçalho persistente e conteúdo principal hierárquico.
- **Portal:** navegação simples, mobile-first e linguagem direta para a pessoa paciente.
- **Mobile:** priorizar conteúdo, manter ações essenciais acessíveis e evitar depender de hover.
- **Foco:** manter foco visível e previsível em links, botões, campos e navegação móvel.

## Demonstração

O seletor `/demo` é uma troca de perspectiva de UX, não uma decisão de autorização. Sempre manter o aviso de que conteúdo e credenciais são fictícios e de que autenticação simulada não protege informações sensíveis.
