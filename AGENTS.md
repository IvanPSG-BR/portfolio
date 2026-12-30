---
name: agents-instructions
description: "Convenções extraídas do histórico Git do portfólio ivanpsg.me. Use ao alterar código, conteúdo, documentação, testes, commits ou workflows neste repositório."
---

# Convenções do Portfólio ivanpsg.me

## Visão geral

O repositório é um portfólio estático em Astro com Deno, documentação separada por público e um pipeline de distribuição de posts para redes sociais. As regras abaixo vêm do histórico de commits e dos documentos canônicos (`AGENTS.md`, `.agents/COMMIT_POLICY.md`, `PRODUCT.md`, `ARCHITECTURE.md`, `DESIGN.md`).

## Documentos relacionados (ler sob demanda)

- Commits: `.agents/COMMIT_POLICY.md`
- Produto e público: `.agents/PRODUCT.md`
- Arquitetura, distribuição e rotas: `ARCHITECTURE.md` e ADRs em `.docs/adr/`
- UI, cores, tipografia e componentes: `DESIGN.md`
- Histórico de uma feature: `.docs/plan-history/00-index.md`
- Tarefas: `.agents/TODO.md` (agentes) e `.docs/TODO.md` (usuário)

## Padrões

### 1. Commits e versionamento

- Use o prefixo de versão do MVP em alterações do site: `` `MVPvX.X.X:` resumo `` seguido de bullets do que mudou.
- Não inclua o bump de versão do `package.json` nos bullets.
- Para rascunhos de post use `` `content-writing:` rascunho sobre [título]. Link: https://ivanpsg.me/blog/[slug] ``.
- Use escopos curtos para mudanças pontuais: `` `docs:` ``, `` `deploy:` ``, `` `ci:` ``, `` `fix:` ``, `` `feat:` ``.
- **Nunca** execute `git push` sem permissão explícita; apenas `git commit -m`.
- Verifique primeiro o que está staged e depois o que não está, sempre excluindo o que está no `.gitignore`.
- Mudanças de funcionalidade entram por branch/PR para `main`; commits em `dev` são promovidos via PR.

### 2. Documentação por público

- `.docs/` é para humanos: texto corrido em português, parágrafos sem quebra artificial de linha, fácil leitura.
- `.agents/` é para LLMs: documentos densos e diretos (ex.: `PRODUCT.md`, `ARCHITECTURE.md` via symlink, `TODO.md`).
- Documentos registram **o quê e o porquê**, nunca o como. Evite listar caminhos, funções, endpoints e constantes; detalhe de implementação vive no código.
- Decisões arquiteturais viram ADR numerada em `.docs/adr/NNNN-*.md` com contexto, decisões `D1..Dn`, alternativas e consequências.
- Planos de implementação finalizados vão para `.docs/plan-history/NN-*.md` e são indexados em `.docs/plan-history/00-index.md`.
- Tarefas simples são separadas: `.docs/TODO.md` (usuário) e `.agents/TODO.md` (agentes). Tarefas têm ID `#n` e aparecem nos dois quando concluídas.
- Ao adicionar arquivos de conteúdo pessoal ou currículo, inclua-os em `LICENSE_CONTENT.md`.

### 3. Runtime e estilo de código

- Execute comandos com Deno, mesmo que o repositório pareça Node: `deno fmt`, `deno lint`, `deno test`, `deno run build`, `deno check`.
- Dev server sempre em background: `deno run dev:bg`; controle com `dev:bg:stop`, `dev:bg:status`, `dev:bg:logs`.
- Não escreva comentários descritivos; a exceção é RegEx.
- Imports TypeScript relativos incluem a extensão `.ts`.
- Estilize com classes TailwindCSS e use a escala nativa (`max-w-300`, `tracking-wider`, `top-14.25`) em vez de valores arbitrários.
- Prefira funções puras e pequenas em `src/lib/` e `src/content-delivery/` para permitir teste sem DOM ou rede.

### 4. Fonte única de verdade e validação

- Dados pessoais, domínio, contatos, rotas e metadados vivem em `src/data.ts` (`USER`, `WEBSITE`); não duplique em componentes nem espalhe variáveis de ambiente desnecessárias.
- Configuração de lentes, tipos e labels vive em `src/lib/lenses.ts`; caminhos compartilhados em `src/lib/paths.ts`.
- Derive valores em vez de hardcodar: prefixos de título de projeto vêm do `type`; o schema rejeita prefixo escrito no JSON.
- Coleções de conteúdo usam loader `glob` e schema Zod com `superRefine` para regras de domínio (URL pública obrigatória, URLs `http`/`https`, título não vazio, tipo único).
- Redirects ficam versionados em `public/_redirects` (302 para defaults mutáveis, 301 apenas para renomes permanentes).
- Garanta que toda regra de negócio validável em build também tenha função pura testada.

### 5. Conteúdo, lentes e distribuição

- Post nasce com `draft: true`; publicar é ato intencional (`draft: false`).
- Distribuição para rede exige `draft: false` **e** tag de rede; posts acima do limite de 3.000 caracteres não são truncados.
- Falha na distribuição nunca pode derrubar o site: o blog permanece online e o post publicado normalmente.
- Não use placeholders em produção; cada lente precisa de conteúdo mínimo real antes do merge.
- Cards do catálogo exibem acesso condicional (`public`, `private`, `none`), sem botão que leve a login ou a case inexistente.
- O blog é a fonte canônica de conteúdo; o catálogo é inventário operacional e cases vivem como posts do blog.
- O site é 100% estático; estado de lente vive na URL e transições respeitam `prefers-reduced-motion`.

### 6. Testes e CI/CD

- Testes ficam ao lado do módulo como `*_test.ts`, usando `Deno.test` e `node:assert/strict`.
- Cubra funções puras de roteamento, ordenação, validação e conversão; use adaptadores mock para integrações externas.
- O workflow de deploy roda `deno fmt`/`deno lint` (ignorando `.docs` e `.agents`), `deno test`, build e deploy no Cloudflare Workers.
- A distribuição dispara via `workflow_run` após deploy verde na `main` (ou `workflow_dispatch`), e o índice é registrado por PR em vez de push direto.
- Antes de considerar uma mudança pronta, rode `deno fmt`, `deno lint`, `deno test` e `deno run build`.

## Boas práticas

1. Atualize a documentação afetada junto com a mudança de código (ADR, plano, `ARCHITECTURE.md`, `DESIGN.md`, `PRODUCT.md`, `README.md`, TODOs).
2. Centralize constantes e configurações; se um valor aparece em dois lugares, derive de uma fonte única.
3. Prefira remoção e simplificação: apague placeholders, rotas e variáveis sem uso em vez de manter código morto.
4. Valide invariantes no schema e em testes puros, não apenas na UI.
5. Mantenha o site resiliente: serviços externos são opcionais e falhas degradam sem afetar o conteúdo.
6. Respeite acessibilidade: links reais, foco visível, navegação por teclado e `aria-label` em ações.

## Erros comuns

1. **Executar `git push` sem pedido** — pare no commit e aguarde permissão explícita.
2. **Escrever comentários explicativos** — remova; se precisar explicar, renomeie ou simplifique o código.
3. **Usar valores arbitrários no Tailwind** — troque pela escala nativa (`max-w-300`, `tracking-wider`, `top-14.25`).
4. **Hardcodar título, domínio, contato ou rota** — importe de `src/data.ts` ou `src/lib/*`.
5. **Documentar implementação em `.docs`/`.agents`** — registre só o quê e o porquê; detalhe fica no código e no plan-history.
6. **Publicar post ou lente sem conteúdo real** — mantenha `draft: true` e não faça merge de placeholder.
7. **Exibir botão de acesso/case inexistente** — use acesso condicional e `case` opcional validado em build.
8. **Deixar a distribuição acoplar o deploy do site** — mantenha os fluxos independentes e degradação graciosa.
9. **Esquecer `LICENSE_CONTENT.md` ao adicionar conteúdo pessoal** — atualize a lista de arquivos protegidos.

## Exemplos

### Bom exemplo

```ts
const homeHref = `/${id}`;
const projectsHref = `/${id}/projetos`;

return {
  ...seed,
  id,
  homeHref,
  projectsHref,
  painel: { ...seed.painel, ctaHref: projectsHref },
};
```

```ts
Deno.test("getLens cai na lente padrão para id ausente ou inválido", () => {
  assert.equal(getLens().id, DEFAULT_LENS);
  assert.equal(getLens("inexistente").id, DEFAULT_LENS);
});
```

### Anti-padrão

```ts
const card = {
  href: "/suporte/projetos",
  // hardcoded: duplica a configuração da lente
};
```

```ts
// Comentário descritivo desnecessário
function ordenar() {
  // ...
}
```

```md
<!-- .docs/ com detalhe de implementação -->
O endpoint `/rest/posts` fica em `src/content-delivery/adapters/linkedin.ts` e usa a constante `MAX_CHARS = 3000`.
```
