# Plano de Implementação: Lentes e Catálogo de Projetos

> **Fonte de verdade:** [`.docs/adr/0002-lentes-e-catalogo-de-projetos.md`](../adr/0002-lentes-e-catalogo-de-projetos.md) (D1–D9).
> **Objetivo:** substituir o posicionamento exclusivo de suporte e a página `/server` por rotas estáticas de lente (`/suporte`, `/dev`, `/automacao`), catálogo aninhado (`/[lente]/projetos`) e inventário de projetos em coleção própria, com cases vivendo no blog.
> **Branch:** `feat/multi-lens-and-projects-catalog` (já existe; D9).
> **Regra de ouro:** o agente **não faz `git push`**. Todos os commits ficam locais; o autor revisa e publica. Não mergear em produção antes do gate de conteúdo da D9.
> **D10 fora do escopo:** suporte long-form no LinkedIn e teaser de IA são pós-MVP e ficam fora desta branch; não alterar o pipeline `src/content-delivery/`.

---

## 0. Instruções de execução para o agente

1. Ler este plano inteiro e a ADR 0002 antes de tocar em qualquer arquivo.
2. Trabalhar na branch `feat/multi-lens-and-projects-catalog`; verificar o worktree antes de começar (já há `ARCHITECTURE.md` modificado e a ADR 0002 não rastreada).
3. Manter os commits na ordem da §5; cada commit deve passar em `deno fmt`, `deno lint` e `deno run build`.
4. Usar `rtk` para comandos `git` quando disponível.
5. Não criar página neutra `/projetos`, página de detalhe de projeto nem renderizar corpo MDX de case no catálogo: `/projetos` é só redirect e os catálogos de inventário são `/[lente]/projetos`, com cards da lente (D2, D6).
6. Não alterar `src/content-delivery/`, o schema do blog, o campo `source` do blog nem o workflow de distribuição.
7. Não fazer `git push`. Ao final, entregar resumo do que foi feito e o resultado do gate de conteúdo D9.
8. Ao concluir a implementação, mover este plano de `.agents/PLAN.md` para `.docs/plan-history/02-lentes-e-catalogo-de-projetos.md` e indexar em `.docs/plan-history/00-index.md`.

---

## 1. Escopo

### 1.1 Dentro do escopo

- Configuração única de lentes (`suporte`, `dev`, `automacao`), com painel e cards Explore por lente (D1).
- Rotas SSG `/suporte`, `/dev`, `/automacao` e `/[lente]/projetos` via `getStaticPaths`, com layout compartilhado, título/meta/OG/breadcrumbs por rota (D2).
- Switch de lente como navegação com `ClientRouter` do Astro, URL sempre sincronizada (D3).
- `public/_redirects` com os três redirects versionados (D4).
- Ordenação pura em build, parameterizada por lente, no catálogo e no painel da home (D5).
- Renomear coleção `server` → `projects`; catálogo como inventário; cases como posts do blog com tag temática; `case: reference("blog")` opcional sem botão morto (D6).
- Schema de projeto com `type` único obrigatório e prefixo de autoria do título derivado do tipo, nunca hardcoded (D7).
- `access: public | private | none` com renderização condicional e sem link morto (D8).
- Migração dos conteúdos atuais e gate de conteúdo mínimo real por lente antes de produção (D9).
- Atualização de documentação afetada e fechamento do TODO #9.

### 1.2 Fora do escopo (não fazer agora)

- D10: artigos long-form no LinkedIn, publicação via MDP, companheiro gerado por IA, disclaimer e emenda ao invariante POSSE.
- Qualquer mudança em `src/content-delivery/`, adaptador LinkedIn, workflow `delivery.yml` ou índice `.content-delivery.json`.
- Alterações no schema do blog (`source`, `draft`, `tags`, `pinned`, `placeholder`) e na busca por tags do blog.
- Página de detalhe de projeto (`/[lente]/projetos/[slug]`): cases vivem no blog.
- Página neutra `/projetos`: apenas redirect.
- Imagens novas, notificação por e-mail, novas redes sociais.
- Atualização do Keystatic para as novas coleções (config atual está desatualizada e não cobre `server`/`blog`; registrar como pendência separada se necessário).

---

## 2. Fatos verificados do repositório

| Fato | Valor |
|---|---|
| Runtime | Deno 2.9.8 (`deno.lock` v5) |
| Framework | Astro 7.4.13, Tailwind CSS 4, MDX |
| Build | `deno run build` (`astro build`) |
| Hospedagem | Cloudflare Workers com assets estáticos (`wrangler.jsonc`, `not_found_handling: "404-page"`) |
| Branch atual | `feat/multi-lens-and-projects-catalog` |
| Rotas atuais | `/`, `/server`, `/server/[slug]`, `/blog`, `/blog/[slug]`, `/llms.txt`, `/robots.txt` |
| Coleções atuais | `server` (title, summary, stack, status, publishedAt, order, placeholder) e `blog` |
| Conteúdo atual | 4 entradas `server` com `placeholder: true`; 1 post de blog real em rascunho e 3 placeholders |
| `public/_redirects` | não existe |
| `ClientRouter` | não usado; scripts de NavBar, blog e links externos não são transition-safe |
| `reference()` | disponível em `astro:content`; Astro 7 valida existência no content layer, mas a renderização precisa tratar referência ausente/rascunho para não gerar botão morto |
| Sitemap | `astro.config.mjs` serializa `/server` e `/blog`; precisa refletir as novas rotas |
| `llms.txt` | lista `/server` como superfície; precisa refletir lentes e catálogo |
| `NavBar` | links fixos `/`, `/server`, `/blog`; precisa ser ciente da lente |
| `BaseLayout` | meta/OG/JSON-LD por página; sem `ClientRouter` |
| Testes de site | não há suíte para lógica de catálogo; existe suíte Deno em `src/content-delivery/` |

---

## 3. Decisões de implementação consolidadas

### 3.1 Modelo de lentes

Config única em `src/lenses.ts`:

| Lente (`id`) | Label | Tipo correspondente (`type`) | Home | Catálogo |
|---|---|---|---|---|
| `suporte` | Suporte | `servico` | `/suporte` | `/suporte/projetos` |
| `dev` | Dev | `software` | `/dev` | `/dev/projetos` |
| `automacao` | Automação | `pipeline` | `/automacao` | `/automacao/projetos` |

- `DEFAULT_LENS = "suporte"` (D4).
- Cada lente define `seo` (`title`, `description`, `image?`), `painel` (`title`, `limit`, `ctaLabel`, `ctaHref`) e `cards` (array de cards Explore com `title`, `description`, `href`).
- Eyebrow e hero são fixos e generalistas no componente de home: perfil de estagiário com prática em infraestrutura, desenvolvimento e automação. Não criar três heroes nem copy de hero por lente (D1).
- O painel da home usa os projetos da coleção `projects` ordenados pela lente e limitados por `painel.limit`; os cards Explore vêm de `cards`.
- `NavBar` usa a lente inferida da URL (`/(suporte|dev|automacao)`), com fallback `suporte`, para montar `Início` e `Projetos`; o link do blog continua `/blog`.

### 3.2 Schema da coleção `projects`

Renomear `src/content/server/` → `src/content/projects/` e a coleção `server` → `projects` em `src/content.config.ts`. Os projetos são dados puros de inventário, não prosa: cada projeto vive em um arquivo JSON próprio em `src/content/projects/<id>.json`, carregado com `glob({ pattern: "**/*.json", base: "./src/content/projects" })`. O nome do arquivo é o `id` usado na ordenação e em mensagens de erro; `publishedAt` em JSON é uma string ISO convertida por `z.coerce.date()`; `case` continua como `reference("blog")` opcional. Não há corpo MDX a renderizar.

Campos:

| Campo | Schema | Observação |
|---|---|---|
| `title` | `z.string()` | Guarda apenas o nome do projeto; o prefixo de autoria é derivado do `type` |
| `summary` | `z.string()` | Descrição breve do inventário |
| `stack` | `z.array(z.string()).default([])` | Mantém badges atuais |
| `status` | `z.enum(["operacional", "experimental", "fora de serviço"]).default("operacional")` | Mantém vocabulário atual |
| `type` | `z.enum(["servico", "software", "pipeline"])` | Obrigatório, único (D7) |
| `access` | `z.enum(["public", "private", "none"])` | Obrigatório (D8) |
| `url` | `z.url().optional()` | Obrigatório quando `access: public`; não renderizar para `private`/`none` |
| `repository` | `z.url().optional()` | URL do repositório do projeto; opcional, renderizada como ação própria |
| `case` | `reference("blog").optional()` | Referência ao post de case no blog (D6) |
| `publishedAt` | `z.coerce.date()` | Mantém data |
| `pinned` | `z.boolean().default(false)` | Ordenação secundária (D5) |
| `placeholder` | `z.boolean().default(false)` | Mantido para transição; proibido em produção pelo gate D9 |

Validações em build (via `superRefine` no schema ou helper de build):

- `access === "public"` exige `url`; `private` e `none` nunca renderizam link de acesso.
- `title` guarda apenas o nome do projeto; o prefixo completo é derivado do `type` (D7): `servico` → `Implantação do`; `software` → `Desenvolvimento do`; `pipeline` → `Automação de`. O schema rejeita `title` que já comece com um desses prefixos, para não duplicar a autoria. Exemplo de dado: `"title": "portfólio ivanpsg.me"`; exibição: `"Desenvolvimento do portfólio ivanpsg.me"`.
- `repository` é opcional e, quando presente, deve usar `http`/`https`; não é a mesma URL de acesso ao serviço (`url`).
- `order` é removido do schema; a ordenação passa a ser pela função pura da D5.
- Referência `case` para post inexistente deve falhar o build (erro explícito); referência para post existente com `draft: true` é válida, mas não renderiza botão até publicar.
- O schema do blog não muda; cases são posts normais em `src/content/blog/*.mdx` com tag temática. O pipeline de distribuição continua lendo apenas essa pasta (D6).

### 3.3 Ordenação por lente (D5)

Função pura `sortProjects(entries, lensId)` em `src/lib/projects.ts`, sem efeitos colaterais e com teste em `src/lib/projects_test.ts`:

1. Tipo correspondente à lente primeiro (`servico` em `suporte`, `software` em `dev`, `pipeline` em `automacao`).
2. Nada é escondido: todos os projetos aparecem no catálogo, independentemente do tipo.
3. Dentro de cada grupo: `pinned` (true primeiro) → status (`operacional` > `experimental` > `fora de serviço`) → título (`localeCompare("pt-BR")`) → `publishedAt` desc → `id` para determinismo total.
4. O catálogo usa a lista completa; o painel da home usa a mesma função com `slice(0, painel.limit)`.
5. O blog permanece cronológico com busca por tags; não aplicar ordenação por lente no blog.

### 3.4 Renderização de cards e botões (D6, D7, D8)

Card de inventário em `src/components/ProjectCard.astro`:

- Título exibido como `getProjectTitle(project)` (prefixo derivado do `type` + `title` do JSON), `summary`, status, tipo, stack e badge `exemplo` quando `placeholder: true`.
- **Case:** botão `Ler case →` para `/blog/<slug>` somente se `case` existir e o post referenciado estiver publicado (`draft: false`). Sem case ou com case em rascunho: nenhum botão (nunca link morto).
- **Acesso público:** botão `Acessar` para `url` somente quando `access: "public"` (com `target="_blank"` e `rel="noopener noreferrer"`).
- **Repositório:** botão `Repositório ↗` para `repository` quando presente, independente de `access`, com `target="_blank"` e `rel="noopener noreferrer"`.
- **Acesso privado:** texto `status · acesso restrito`, sem botão nem link para login/Zero Trust.
- **Sem acesso:** nenhum botão de acesso.
- O catálogo não renderiza corpo de case nem cria rota de detalhe; só renderiza os dados JSON do inventário, e o case vive no blog.

### 3.5 Rotas e redirects

| URL | Comportamento |
|---|---|
| `/` | `302` → `/suporte` via `public/_redirects` |
| `/projetos` | `302` → `/suporte/projetos` via `public/_redirects` |
| `/projects` | `301` → `/projetos` via `public/_redirects` (rota antiga em inglês) |
| `/server` | `301` → `/projetos` via `public/_redirects` |
| `/suporte`, `/dev`, `/automacao` | Home da lente, SSG via `getStaticPaths` |
| `/suporte/projetos`, `/dev/projetos`, `/automacao/projetos` | Catálogo da lente, SSG via `getStaticPaths` |
| `/blog`, `/blog/[slug]` | Mantidos como estão |
| `/server/[slug]` | Removido; cases passam a ser `/blog/[slug]` |

- `public/_redirects` é a única fonte dos redirects (D4); não usar dashboard da Cloudflare nem `redirects` no `astro.config.mjs`.
- Remover `src/pages/index.astro`, `src/pages/server/index.astro` e `src/pages/server/[slug].astro`.
- `src/pages/[lente]/index.astro` e `src/pages/[lente]/projetos.astro` compartilham layout e usam `getStaticPaths` com as três lentes.
- Título, meta description, canonical, OG/Twitter e breadcrumbs por rota; `seo.image` por lente com fallback `/og-image.png`.
- Atualizar `sitemap.serialize` em `astro.config.mjs` para as novas rotas (remover regras de `/server`); redirects não entram no sitemap.
- Atualizar `src/pages/llms.txt.ts` com as três lentes, catálogos e blog; remover `/server`.

### 3.6 Navegação com View Transitions (D3)

- Adicionar `<ClientRouter />` de `astro:transitions` no `<head>` do `BaseLayout.astro`.
- O switch de lente (`src/components/LensSwitch.astro`) usa `<a href>` normais para as rotas de home ou catálogo da lente; o `ClientRouter` intercepta a navegação e mantém a URL sincronizada.
- Ajustar todos os scripts para rodar em `astro:page-load` (e não apenas no carregamento inicial): menu mobile da `NavBar`, filtro de tags do blog e links externos do `BaseLayout`. Evitar listeners duplicados.
- Respeitar `prefers-reduced-motion` (animação de view transition desativada/reduzida quando solicitado).
- O estado da lente vive na URL, nunca em `localStorage`.

---

## 4. Estrutura de arquivos prevista

```text
src/
├── lenses.ts                          # novo: config das lentes + DEFAULT_LENS
├── lib/
│   ├── projects.ts                    # novo: sort puro, resolução de case, regras de acesso
│   └── projects_test.ts               # novo: testes Deno da ordenação e regras
├── components/
│   ├── LensSwitch.astro               # novo: links home/catálogo entre lentes
│   ├── ProjectPanel.astro             # novo: painel de status da home por lente
│   ├── ProjectCard.astro              # novo: card de inventário com case/acesso
│   ├── StatusBadge.astro              # opcional: status reutilizado em painel/card
│   ├── NavBar.astro                   # atualizar: links cientes da lente + script transition-safe
│   └── ...
├── layouts/
│   └── BaseLayout.astro               # atualizar: ClientRouter, meta geral, script transition-safe
├── pages/
│   ├── [lente]/
│   │   ├── index.astro                # novo: home da lente
│   │   └── projetos.astro             # novo: catálogo da lente
│   ├── blog/                          # atualizar scripts transition-safe
│   ├── index.astro                    # remover
│   ├── server/                        # remover
│   └── llms.txt.ts                    # atualizar
├── content/
│   ├── projects/                      # renomeado de server/; um JSON por projeto
│   └── blog/                          # cases novos (sem mudança de schema)
├── content.config.ts                  # renomear coleção + schema projects + loader JSON
├── styles/global.css                  # ajustes de reduced motion se necessário
public/
└── _redirects                         # novo: 3 redirects da D4
astro.config.mjs                       # atualizar sitemap
.github/workflows/deno-deploy.yml      # opcional/requerido: rodar deno test src/lib/
```

---

## 5. Sequência de implementação e commits

Cada commit deve deixar o build verde. Não fazer push.

### Commit 1 — `feat(projects): adiciona config de lentes e ordenação pura`

- Criar `src/lenses.ts` com ids, labels, mapeamento tipo↔lente, `DEFAULT_LENS`, `seo`, `painel`, `cards` e helper `getLens`.
- Criar `src/lib/projects.ts` com `sortProjects`, resolução de case publicado e regras de exibição de acesso.
- Criar `src/lib/projects_test.ts` cobrindo: tipo correspondente primeiro, todos os projetos presentes, `pinned`, status, desempate por título/data/id, case rascunho sem botão, case inexistente erro, `access` public/private/none, prefixo de título derivado do tipo e validação de `repository`.
- Rodar `deno test src/lib/` e `deno run build`.

### Commit 2 — `feat(content): renomeia coleção server para projects e define schema`

- Criar um JSON por projeto em `src/content/projects/<id>.json` (sem `.mdx`), com o `id` vindo do nome do arquivo.
- Atualizar `src/content.config.ts`: remover `server`, criar `projects` com schema da §3.2 e loader `glob({ pattern: "**/*.json", base: "./src/content/projects" })`, manter `blog` inalterado.
- Migrar os dados das 4 entradas atuais para JSON: `type: "servico"`, `access` coerente (`private` ou `none`; nunca `public` sem URL segura), `title` apenas com o nome do projeto (sem prefixo `Implantação ...`), remover `order`, adicionar `pinned: false`, manter `placeholder: true` apenas como transição; `publishedAt` como string ISO.
- Criar entradas iniciais de `dev` (projeto do próprio site, `type: software`, `access: public` com URL ou `none` conforme decisão de conteúdo) e `automacao` (pipeline de distribuição, `type: pipeline`, `access: none`), com fatos reais e sem placeholder.
- Atualizar temporariamente as páginas antigas (`index.astro`, `server/index.astro`, `server/[slug].astro`) para ler `projects` e compilar; elas serão removidas no Commit 3.
- Rodar `deno fmt`, `deno lint` e `deno run build`.

### Commit 3 — `feat(routes): cria rotas de lente e catálogo com View Transitions`

- Criar `LensSwitch.astro`, `ProjectPanel.astro`, `ProjectCard.astro` (e `StatusBadge.astro` se usar).
- Criar `src/pages/[lente]/index.astro`:
  - `getStaticPaths` das três lentes;
  - hero e eyebrow fixos e generalistas (sem copy exclusiva de suporte);
  - painel da lente com projetos ordenados por `sortProjects` e limitados por `painel.limit`;
  - cards Explore de `lens.cards`;
  - `BaseLayout` com `seo.title`, `seo.description`, `seo.image` e breadcrumbs.
- Criar `src/pages/[lente]/projetos.astro`:
  - `getStaticPaths` das três lentes;
  - catálogo com todos os projetos ordenados por `sortProjects` (nada escondido);
  - cards sem corpo MDX, com botões condicionais de case, acesso e repositório;
  - título/meta/OG/breadcrumbs da rota.
- Remover `src/pages/index.astro`, `src/pages/server/index.astro` e `src/pages/server/[slug].astro`.
- Criar `public/_redirects` com exatamente:
  ```text
  / /suporte 302
  /projetos /suporte/projetos 302
  /projects /projetos 301
  /server /projetos 301
  /server/* /suporte/projetos 301
  ```
- Atualizar `NavBar.astro` para links cientes da lente e script em `astro:page-load`.
- Adicionar `<ClientRouter />` em `BaseLayout.astro`; atualizar meta default/descrição e Person schema para identidade generalista; adaptar script de links externos para `astro:page-load`.
- Atualizar script de filtro de tags em `src/pages/blog/index.astro` para `astro:page-load` (e idempotência).
- Atualizar `astro.config.mjs` (sitemap) e `src/pages/llms.txt.ts`.
- Rodar `deno fmt`, `deno lint`, `deno test src/lib/` e `deno run build`; inspecionar `dist/` (rotas, `_redirects`, sitemap, llms).

### Commit 4 — `docs(content): fecha gate de conteúdo e documentação das lentes`

- Substituir entradas `placeholder: true` por inventário real de Suporte (serviços reais do servidor pessoal), sem inventar fatos nem URLs públicas.
- Garantir pelo menos um projeto real por lente e painéis não vazios; remover `placeholder: true` do que for publicado em produção.
- Escrever/publicar cases em `src/content/blog/*.mdx` com tag temática; vincular `case` nos projetos correspondentes apenas para posts publicados (`draft: false`); caso em rascunho deve continuar sem botão.
- Verificar que cases não alteram o pipeline: sem mudança em `src/content-delivery/`; tag de rede só entra se o autor quiser distribuir o case.
- Atualizar `ARCHITECTURE.md` (superfícies, rotas, coleção `projects`, cases no blog, referência à ADR 0002).
- Atualizar `PRODUCT.md` (posicionamento generalista, páginas/lentes/catálogo, usuários).
- Atualizar `DESIGN.md` (Status List por lente, cards com case/acesso/repositório, switch de lente; âmbar continua reservado a CTA).
- Marcar `.docs/TODO.md` #9 como concluído e registrar o plano em `.docs/plan-history/` (após implementação).
- Rodar todas as verificações da §7.

---

## 6. Gate de conteúdo mínimo (D9)

Não mergear na branch de produção (`main`; a ADR cita `prod`) antes de cumprir:

- [ ] Cada lente tem projeto real no catálogo (`placeholder: false` ou ausente).
- [ ] Cada painel da home tem itens reais (nenhum painel vazio).
- [ ] Limiar mínimo por lente satisfeito (exemplos da ADR: 2 posts + 1 case finalizado, ou 1 post + 2 cases em andamento).
- [ ] Nenhum `placeholder: true` visível em produção.
- [ ] Nenhum botão de case para post ausente/rascunho.
- [ ] Nenhum botão de acesso para `access: private`/`none`; nenhum URL inseguro marcado como público.
- [ ] Títulos de projetos sem prefixo hardcoded; prefixo de autoria derivado do `type`.

---

## 7. Verificação e critérios de aceite

### 7.1 Comandos

```bash
deno fmt
deno lint
deno test src/lib/
deno run build
```

Verificações manuais no build/servidor de desenvolvimento (`deno run dev:bg`, acessar `/suporte`):

- `/suporte`, `/dev`, `/automacao` renderizam; eyebrow/hero fixos; apenas painel e Explore mudam.
- `/[lente]/projetos` renderiza todos os projetos ordenados; tipo da lente primeiro; `pinned` e status respeitados.
- Switch entre homes e entre catálogos não recarrega a página, atualiza a URL e funciona por teclado; voltar/avançar do navegador funciona.
- Menu mobile, filtro de tags do blog e links externos funcionam após navegação client-side.
- Card público mostra `Acessar`; privado mostra `status · acesso restrito`; `none` não mostra acesso; case publicado mostra `Ler case →`; rascunho/ausente não mostra botão; `repository` presente mostra `Repositório ↗`.
- `dist/_redirects` contém as cinco linhas; validar redirects em `wrangler dev`/deploy (o `astro dev` não processa `_redirects`).
- `sitemap` contém as novas rotas e não contém `/server`; `llms.txt` atualizado.
- Layout responsivo, foco visível, contraste AA, `prefers-reduced-motion` respeitado.

### 7.2 Matriz de aceite por decisão

| Decisão | Critério de aceite |
|---|---|
| D1 | Identidade generalista fixa; somente `painel` e `cards` mudam por lente via config |
| D2 | 3 homes + 3 catálogos SSG; sem página neutra; título/meta/OG por rota |
| D3 | `ClientRouter` navega entre rotas de lente/catálogo sem reload; URL sincronizada |
| D4 | `_redirects` com `/→/suporte 302`, `/projetos→/suporte/projetos 302`, `/projects→/projetos 301`, `/server→/projetos 301` |
| D5 | `sortProjects` puro, determinístico, parameterizado; nada escondido; blog inalterado |
| D6 | Coleção `projects`; catálogo inventário; cases no blog com `case: reference("blog")`; sem botão morto |
| D7 | `type` único obrigatório; prefixo de autoria derivado do tipo, nunca hardcoded |
| D8 | `access` condicional; privado sem link; público só com URL segura |
| D9 | Branch única; gate de conteúdo mínimo antes de produção |
| D10 | Fora do escopo; pipeline intacto |

---

## 8. Riscos e cuidados

- **`reference()` não garante falha visual:** validar referência inexistente com erro explícito no build e esconder case em rascunho; não confiar só no log do content layer.
- **Scripts com `ClientRouter`:** scripts inline atuais rodam uma vez; sem `astro:page-load` o menu mobile e o filtro do blog quebram após navegação client-side. Testar navegação de catálogo → blog → lente.
- **`_redirects`:** não funciona em `astro dev`; testar no runtime de assets (Wrangler) e confirmar que `public/_redirects` foi copiado para `dist/`. Não duplicar redirects em config do Astro.
- **Remoção de `index.astro`:** `/` passa a depender exclusivamente de `_redirects`; verificar que o deploy não serve 404 na raiz.
- **Conteúdo placeholder:** não deixar exemplos passarem pelo gate D9; o inventário precisa refletir serviços reais.
- **Título com concordância:** validar o verbo (`Implantação`, `Desenvolvimento`, `Automação`) e aceitar `do/da/de` para não rejeitar português correto.
- **OG por lente:** título/descrição/URL já variam por rota; se forem criadas imagens OG dedicadas, configurar `seo.image` por lente e manter fallback `/og-image.png`.
- **Sitemap/canonical:** rotas antigas não devem aparecer; conferir `dist/sitemap-0.xml` e canonical de cada página.

---

## 9. Ordem resumida

1. Config de lentes + sort puro + testes.
2. Renomear coleção/schema + migrar conteúdo + entradas Dev/Automação.
3. Componentes + rotas `[lente]` + `_redirects` + `ClientRouter` + scripts + sitemap/llms.
4. Conteúdo real/cases + docs + gate D9 + verificação final.
