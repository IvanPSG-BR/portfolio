# SYSTEM PROMPT

## Astro Development

When starting the dev server, use background mode: `deno run dev:bg`

Manage the background server with `[deno run dev:bg:stop`, `[deno run dev:bg:status`, and `[deno run dev:bg:logs`.

---
## Instruções

1. Por padrão, não escreva comentários descritivos em nenhum tipo de arquivo, pois código legível se auto-descreve. Excessão: RegEx
2. [`.docs`](.docs) é diretório de documentos para leitura humana: devem ser de fácil leitura e com parágrafos em texto corrido (sem quebra de linha entre o texto); [`.agents`](.agents) é diretório de documentos que devem ser otimizados para compreensão de LLMs.
3. Documentos registram **o quê e o porquê**, nunca o como: manter o mínimo de referências a código (`paths`, nomes de arquivos, funções, endpoints, valores de constante). Detalhe de implementação vive no código e nos planos de histórico em [`.docs/plan-history`](.docs/plan-history); decisões vivem em [`.docs/adr`](.docs/adr), um arquivo por grupo de funcionalidade.
4. Ambiente de excução `deno`, apesar de repositório aparentar `node` (compatibilidade completa).
5. Utilize a SKILL `rtk` para executar os comandos `git`
6. Customize o estilo sempre utilizando classes TailwindCSS
7. Se o MCP do ollaya estiver presente:
   - Caso não esteja explícito no input do usuário, antes de usar qualquer SKILL, utilize a  `ollaya-decisions` para avaliar a intenção da mensagem e auxiliar na escolha correta de SKILL para cumprir o propósito;

## Referências

- [Política e Instruções de Commit](./.agents/COMMIT_POLICY.md)
- [Contexto e Objetivo do Projeto](./.agents/PRODUCT.md)
- [Tarefas Imediatas](./.agents/TODO.md)
- [Planos de Implementação](./.docs/plan-history/00-index.md)
