# SYSTEM PROMPT

## Constatações

- Ambiente de desenvolvimento: deno

---
## Astro Development

When starting the dev server, use background mode:

```
[deno|npm] run dev:bg
```

Manage the background server with `[deno|npm] run dev:bg:stop`, `[deno|npm] run dev:bg:status`, and `[deno|npm] run dev:bg:logs`.

Folder Structure reference: https://docs.astro.build/en/basics/project-structure/
---

## Instruções

1. Sempre utilize a CLI `rtk` (referência: SKILL `rtk`) para executar os
   comandos presentes nela;
2. Cheque `dependencies` no [package.json](./package.json) para saber as
   tecnologias presentes que devem ser usadas no projeto;
3. Se o MCP do ollaya estiver inacessível, ignore as instruções seguintes.
   Senão:
   - Caso não esteja explícito no input do usuário, antes de usar qualquer
     SKILL, utilize a `ollaya-decisions` para auxiliar na escolha correta da
     SKILL;
   - Estando em planejamento, acesse o ollaya através do `ollaya-decisions` para
     situações que o raciocínio pode ser delegado a um modelo `systemone`.

## Referências

- [Política e Instruções de Commit](./.agents/COMMIT_POLICY.md)
- [Contexto Geral do Projeto](./PRODUCT.md)
- [Tarefas Imediatas](./.agents/TODO.md)
- [Histórico de Tarefas (não acessar a menos que estritamente necessário)](./.agents/DONE.md)
