# SYSTEM PROMPT

---
## Astro Development

When starting the dev server, use background mode:

```
deno run dev:bg
```

Manage the background server with `deno run dev:bg:stop`, `deno run dev:bg:status`, and `deno run dev:bg:logs`.

Folder Structure reference: https://docs.astro.build/en/basics/project-structure/

---
## Instruções

1. Sempre utilize a SKILL `rtk` para executar comandos existentes em sua CLI;
2. Cheque `dependencies` no [package.json](./package.json) para saber as tecnologias presentes que devem ser usadas no projeto;
3. Se não for possível se conectar ao MCP do ollaya, ignore as instruções seguintes. Senão:
    - Caso não esteja explícito no input do usuário, antes de usar qualquer SKILL, utilize a `ollaya-decisions` para auxiliar na escolha correta da SKILL;
    - Estando em planejamento, acesse o ollaya através do `ollaya-decisions` para situações que o raciocínio pode ser delegado a um modelo `systemone`.

## Referências

- [Política e Instruções de Commit](./.agents/COMMIT_POLICY.md)
- [Contexto Geral do Projeto](./PRODUCT.md)
