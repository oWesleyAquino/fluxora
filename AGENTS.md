## Fluxora — orientações do projeto

- O produto é uma plataforma de gestão clínica multidisciplinar. Não trate pacientes como leads nem represente cuidado clínico como funil comercial.
- Leia `docs/product-brief.md`, `docs/ux-guidelines.md`, `docs/design-system.md` e `docs/permissions.md` antes de alterar fluxos centrais.
- Preserve TypeScript strict, acessibilidade WCAG 2.2 AA, navegação por teclado, responsividade, privacidade e estados honestos. Não apresente telas demonstrativas como operações reais.
- Dados, contas e valores do demo são inteiramente fictícios e públicos. A autenticação e os perfis atuais simulam UX; não são controles de segurança ou RBAC.
- Não adicione credenciais, informações reais de pacientes, segredos, integrações de pagamento ou dados clínicos reais.
- Para funcionalidades que ainda não existem, mostre claramente indisponibilidade/estado vazio. Não use botões com aparência funcional para ações inativas.
- Verifique com `npm run lint`, `npx tsc --noEmit` e `npm run build` após mudanças de aplicação.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
