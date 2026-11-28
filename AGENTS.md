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

1. Caso não esteja explícito no input do usuário, antes de usar qualquer SKILL, utilize a `ollaya-decisions` para auxiliar na escolha correta da SKILL;
2. Estando em planejamento, acesse o ollaya através do `ollaya-decisions` para situações que o raciocínio pode ser delegado a um modelo `systemone`;
3. Cheque `dependencies` no [package.json](./package.json) para saber as tecnologias presentes que devem ser usadas no projeto.
