# SYSTEM PROMPT

## Astro Development

When starting the dev server, use background mode: `deno run dev:bg`

Manage the background server with `[deno run dev:bg:stop`, `[deno run dev:bg:status`, and `[deno run dev:bg:logs`.

---
## Instruções

1. Ambiente de excução `deno`, apesar de repositório aparentar `node` (compatibilidade completa).
2. Utilize a SKILL `rtk` para executar os comandos `git`
3. Customize o estilo sempre utilizando classes TailwindCSS
4. Se o MCP do ollaya estiver presente:
   - Caso não esteja explícito no input do usuário, antes de usar qualquer SKILL, utilize a  `ollaya-decisions` para avaliar a intenção da mensagem e auxiliar na escolha correta de SKILL para cumprir o propósito;

## Referências

- [Política e Instruções de Commit](./.agents/COMMIT_POLICY.md)
- [Contexto e Objetivo do Projeto](./.agents/PRODUCT.md)
- [Tarefas Imediatas](./.agents/TODO.md)
- [Plano de Implementação Atual](./.agents/PLAN.md)
