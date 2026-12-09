# Plano de Implementação — Distribuição de Posts (MVP)

> **Fonte de verdade:** [`ARCHITECTURE.md`](../ARCHITECTURE.md). Em caso de conflito, o
> `ARCHITECTURE.md` prevalece.
> **Objetivo:** implementar a Fase 1 (MVP) da distribuição de posts para o
> LinkedIn — fluxo real, testável sem a API real, pronto para receber o token
> verdadeiro.
> **Regra de ouro:** o agente **não faz `git push`**. Todos os commits ficam
> locais; o autor revisa e publica. Nenhuma ação de rede social real é
> executada durante a implementação.

---

## 0. Instruções de execução para o agente

1. Leia este documento inteiro antes de tocar em qualquer arquivo.
2. **Não re-explore o repositório** — os fatos verificados estão na §2.
3. Trabalhe em uma branch local (`feat/content-delivery-mvp`), nunca direto na
   `main`.
4. Execute os commits na ordem da §6. Cada commit deve compilar e testar
   isoladamente.
5. Antes de cada commit, rode:
   ```bash
   deno fmt src/content-delivery/
   deno lint src/content-delivery/
   deno test --allow-read --allow-write --allow-env src/content-delivery/
   ```
6. **Não execute `git push`.** Ao final, entregue o resumo do que foi feito e
   aguarde revisão humana.
7. Use `rtk` para comandos de shell quando disponível (`rtk read`,
   `rtk grep`, `rtk test`); caso contrário, use os comandos equivalentes.
8. **Não remova o campo `source`** do schema nesta fase — isso é Fase 3 (§13).
9. Não altere a coleção `homelab`.
10. Não adicione imagem, notificação por e-mail nem outras redes.

---

## 1. Escopo

### 1.1 Dentro do escopo

- Workflow `.github/workflows/delivery.yml` (hoje **vazio**).
- Módulos em `src/content-delivery/`:
  - `routes.ts` — vocabulário de tags de distribuição.
  - `adapters/types.ts` — contratos, erros e `RemotePostRef`.
  - `adapters/linkedin.ts` — adaptador LinkedIn (serialize, publish, health).
  - `convert.ts` — MDX renderizado (HTML) → objeto de texto.
  - `index.ts` — leitura/escrita de `.content-delivery.json`.
  - `delivery.ts` — orquestrador (entry point).
  - `*_test.ts` — testes unitários.
  - `testing/mock-linkedin.ts` — servidor mock local para validar o fluxo HTTP.
- `.content-delivery.json` inicial versionado: `{ "posts": {} }`.
- Mudança de conteúdo: `linkedin-primeiros-passos.mdx` recebe `draft: true`.
- Dependências novas: `gray-matter` e `cheerio` no `package.json`.

### 1.2 Fora do escopo (não fazer agora)

- Remoção do campo `source` e adaptação dos badges (`sourceLabel`) — Fase 3.
- Publicação com imagem — Fase 2.
- Notificação por e-mail — pós-MVP.
- Outras redes — não planejadas; só entram se houver decisão explícita futura.
- Campo `type` e templates por tipo — Fase 4.
- Correção do default `draft: false` no schema Astro — Fase 3 (ver §12.1).
- Remoção dos posts placeholder — editorial, fora do plano.
- Qualquer `git push` ou publicação real no LinkedIn.

---

## 2. Fatos verificados do repositório

| Fato | Valor |
|---|---|
| Runtime | Deno 2.9.8 (`deno.lock` v5, `denoland/setup-deno@v2.0.4`) |
| Build | `deno run build` (script `build` = `astro build`) |
| Output | `dist/blog/{slug}/index.html` |
| Conteúdo do post no HTML | `<article class="case-content">` (só o corpo MDX; o `<h1>` fica fora) |
| Schema do blog | `src/content.config.ts`: `draft` default **false**, `placeholder` default false, `source` enum |
| Posts em `src/content/blog/` | 3 placeholders: `agregador-por-que`, `instagram-bastidores`, `linkedin-primeiros-passos` |
| `linkedin-primeiros-passos.mdx` | `tags: ["homelab", "linkedin"]`, `placeholder: true`, **sem `draft`** |
| Workflow de deploy | `.github/workflows/deno-deploy.yml` (push na `main`, sem filtro de paths) |
| Hosting | Cloudflare Workers com assets estáticos (`wrangler.jsonc`, `portfolio.ivanpsg.me`) |
| Site URL | `PUBLIC_DOMAIN` env, fallback `https://ivanpsg.me` |
| `.gitignore` | `dist/` já ignorado |
| `src/content-delivery/` | **não existe** |
| `delivery.yml` | existe, **0 linhas** |
| `package.json` | sem `gray-matter`/`cheerio`; sem scripts de distribuição |

### 2.1 Gate seguro contra o default `draft: false`

O pipeline **não usa o schema Astro** para decidir o gate. Ele lê o
frontmatter bruto com `gray-matter`, onde `draft` só existe se estiver escrito
no arquivo. A regra do gate exige `draft === false` **estrito**:

```text
distribuir(post) =
    (post.draft === false)          // estrito: undefined não passa
    AND (post.placeholder !== true)
    AND (tags do post ∩ DISTRIBUTION_TAGS ≠ ∅)
```

Assim, qualquer post sem `draft` explícito é tratado como não distribuível,
independentemente do default `false` do schema Astro. Isso evita mexer no
schema agora e mantém o site como está.

---

## 3. Decisões consolidadas

| Tema | Decisão |
|---|---|
| Runtime do pipeline | Deno puro, `deno run` direto no workflow |
| Build | Build completo do Astro antes da distribuição |
| Parse HTML | `cheerio`, seletor `article.case-content` com fallback `article` → `main` |
| Frontmatter | `gray-matter` |
| Detecção | Varredura completa de `src/content/blog/*.mdx` |
| Gate | `draft === false` estrito + `!placeholder` + tag de distribuição |
| Contrato convert→adapter | `ConvertedPost` (`title`, `bodyText`, `hashtags`, `contentDeliveryTags`, `slug`) |
| Retry | Dentro do adapter (1 tentativa + 3 retries: 10s/60s/300s) |
| Validação 3000 chars | No adapter LinkedIn, antes do POST |
| 401 | Erro terminal com instrução de renovação manual |
| Multi-tag (genérico) | Loop sobre `DISTRIBUTION_TAGS ∩ post.tags`; só `linkedin` ativo |
| Workflow | Job único, steps sequenciais |
| Permissões Deno | `--allow-net --allow-read --allow-write --allow-env` |
| Step summary | Tabela Markdown |
| Log | JSON por linha no stdout + step summary |
| Notificação e-mail | Postergada (pós-MVP) |
| `workflow_dispatch` com `slug` | Atalho: processa só aquele post |
| Testes | `*_test.ts` junto dos módulos, documentados (§9) |
| `deno.json` | Não criar |
| Coleção | Somente `blog` |
| Push | Nenhum push pelo agente; commits locais |
| Índice | Workflow commita `.content-delivery.json` com `[skip ci]` (idempotência); desativável |

---

## 4. Estrutura de arquivos

```text
src/content-delivery/
├── routes.ts
├── convert.ts
├── convert_test.ts
├── index.ts
├── index_test.ts
├── delivery.ts
├── adapters/
│   ├── types.ts
│   ├── linkedin.ts
│   └── linkedin_test.ts
└── testing/
    └── mock-linkedin.ts

src/content/blog/.content-delivery.json   # { "posts": {} }
.github/workflows/delivery.yml      # preenchido
package.json                          # + gray-matter, + cheerio
src/content/blog/linkedin-primeiros-passos.mdx  # + draft: true
```

---

## 5. Contratos e tipos

### 5.1 `src/content-delivery/routes.ts`

```ts
export const DISTRIBUTION_TAGS = {
  linkedin: "linkedin",
} as const;

export type ContentDeliveryTag =
  (typeof DISTRIBUTION_TAGS)[keyof typeof DISTRIBUTION_TAGS];

export function isContentDeliveryTag(tag: string): tag is ContentDeliveryTag {
  return Object.hasOwn(DISTRIBUTION_TAGS, tag);
}
```

> Adicionar rede nova = uma linha aqui + um arquivo de adapter. O
> `delivery.ts` não muda.

### 5.2 `src/content-delivery/adapters/types.ts`

```ts
import type { ContentDeliveryTag } from "../routes.ts";

export interface RemotePostRef {
  postId: string;
  url: string;
  deliveredAt: string; // ISO-8601
}

export interface ConvertedPost {
  slug: string;
  title: string;
  bodyText: string;
  hashtags: string[];
  contentDeliveryTags: ContentDeliveryTag[];
}

export interface DistributorAdapter {
  readonly rede: ContentDeliveryTag;
  serialize(post: ConvertedPost): string;
  publish(text: string): Promise<RemotePostRef>;
  health(): Promise<boolean>;
}

/** Falha que não deve ser repetida (conteúdo, permissão, token). */
export class TerminalError extends Error {
  override name = "TerminalError";
}

/** Falha transitória; `retryAfterMs` vem do `Retry-After`, quando existir. */
export class RetryableError extends Error {
  override name = "RetryableError";
  constructor(message: string, readonly retryAfterMs?: number) {
    super(message);
  }
}
```

### 5.3 `src/content-delivery/index.ts`

```ts
import type { RemotePostRef } from "./adapters/types.ts";

export const DEFAULT_INDEX_PATH = "src/content/blog/.content-delivery.json";

export interface ContentDeliveryIndex {
  posts: Record<string, Record<string, RemotePostRef>>;
}

export async function readIndex(path = DEFAULT_INDEX_PATH): Promise<ContentDeliveryIndex> {
  try {
    return JSON.parse(await Deno.readTextFile(path)) as ContentDeliveryIndex;
  } catch (err) {
    if (err instanceof Deno.errors.NotFound) return { posts: {} };
    throw err;
  }
}

export async function writeIndex(
  index: ContentDeliveryIndex,
  path = DEFAULT_INDEX_PATH,
): Promise<void> {
  await Deno.writeTextFile(path, `${JSON.stringify(index, null, 2)}\n`);
}

export function isDelivered(
  index: ContentDeliveryIndex,
  slug: string,
  rede: string,
): boolean {
  return Boolean(index.posts[slug]?.[rede]?.postId);
}

export function markDelivered(
  index: ContentDeliveryIndex,
  slug: string,
  rede: string,
  ref: RemotePostRef,
): void {
  index.posts[slug] ??= {};
  index.posts[slug][rede] = ref;
}
```

---

## 6. Ordem de implementação (commits atômicos)

Cada commit abaixo é independente e verificável. A ordem minimiza
dependências entre arquivos.

| # | Commit | Arquivos | Verificação |
|---|---|---|---|
| 1 | `fix(content): marca post placeholder do LinkedIn como rascunho` | `src/content/blog/linkedin-primeiros-passos.mdx` | Post não aparece em `getStaticPaths` |
| 2 | `feat(content-delivery): define tipos do adaptador e erros` | `src/content-delivery/adapters/types.ts` | `deno check` |
| 3 | `feat(content-delivery): define vocabulário de tags de distribuição` | `src/content-delivery/routes.ts` | `deno check` |
| 4 | `feat(content-delivery): implementa conversão MDX renderizado para texto` | `convert.ts`, `convert_test.ts`, `package.json` (deps) | `deno test` |
| 5 | `feat(content-delivery): implementa índice de distribuição` | `index.ts`, `index_test.ts`, `.content-delivery.json` | `deno test` |
| 6 | `feat(content-delivery): implementa adaptador LinkedIn` | `adapters/linkedin.ts`, `adapters/linkedin_test.ts` | `deno test` |
| 7 | `feat(content-delivery): implementa orquestrador de distribuição` | `delivery.ts` | dry-run local |
| 8 | `ci(content-delivery): adiciona workflow de distribuição` | `.github/workflows/delivery.yml` | YAML válido |

### 6.1 Commit 1 — Conteúdo

Editar `src/content/blog/linkedin-primeiros-passos.mdx` e adicionar
`draft: true` ao frontmatter (o campo está ausente hoje):

```yaml
---
title: "Primeiros passos no homelab"
summary: "Conteúdo agregado do LinkedIn sobre começar um laboratório em casa."
publishedAt: 2026-10-01
tags: ["homelab", "linkedin"]
source: "linkedin"
placeholder: true
draft: true
---
```

Motivo: o post tem a tag `linkedin` e, sem `draft`, seria elegível ao gate
assim que o default fosse corrigido. Além disso, o autor pediu explicitamente
para marcá-lo como rascunho — ele será removido depois.

### 6.2 Commit 4 — Dependências

Adicionar em `package.json` → `dependencies`:

```json
"cheerio": "^1.0.0",
"gray-matter": "^4.0.3"
```

Depois rodar `deno install` para atualizar `deno.lock`.

> Se `deno check` reclamar de tipos do `gray-matter`, adicionar
> `@types/gray-matter` em `devDependencies` ou usar o import
> `import matter from "npm:gray-matter@^4"`.

---

## 7. Detalhes de implementação por módulo

### 7.1 `convert.ts`

Responsabilidade: transformar o par `(frontmatter, HTML renderizado)` em
`ConvertedPost`. Não conhece LinkedIn nem HTTP.

```ts
import matter from "gray-matter";
import * as cheerio from "cheerio";
import type { ConvertedPost } from "./adapters/types.ts";
import { type ContentDeliveryTag, isContentDeliveryTag } from "./routes.ts";

export interface PostFrontmatter {
  title: string;
  tags: string[];
  draft?: boolean;
  placeholder?: boolean;
  [key: string]: unknown;
}

export function parseFrontmatter(source: string): {
  data: PostFrontmatter;
  content: string;
} {
  const { data, content } = matter(source);
  return { data: data as PostFrontmatter, content };
}

export function content-deliveryTagsOf(tags: string[]): ContentDeliveryTag[] {
  return tags.filter(isContentDeliveryTag);
}

export function shouldDistribute(data: PostFrontmatter): boolean {
  return data.draft === false &&
    data.placeholder !== true &&
    contentDeliveryTagsOf(data.tags ?? []).length > 0;
}

export function buildConvertedPost(
  slug: string,
  data: PostFrontmatter,
  html: string,
  siteUrl: string,
): ConvertedPost { /* ... */ }
```

#### Regras de HTML → texto (tabela de referência)

| Elemento | Saída |
|---|---|
| `<p>` | texto + `\n\n` |
| `<h1>`…`<h6>` | texto + `\n\n` (sem `#`) |
| `<ul><li>` | `- texto\n` por item, bloco seguido de `\n` |
| `<ol><li>` | `1. texto\n`, numerado, bloco seguido de `\n` |
| `<blockquote>` | texto + `\n\n` (sem `>`) |
| `<pre>` / `<pre><code>` | texto do `<code>` + `\n\n`, sem syntax highlight |
| `<hr>` | `\n` |
| `<img>` / `<figure>` | **omitir** (Fase 1) |
| `<a href>` | `texto (urlAbsoluta)`; relativo → `siteUrl + href`; `mailto:` preservado |
| `<strong>`, `<em>`, `<code>` inline | só o texto |
| `<br>` | `\n` |
| `<table>` | achatar em linhas `célula \| célula` |

- Raiz: `$("article.case-content").first()`; fallback `$("article").first()`;
  fallback `$("main").first()`.
- Normalizar: `trim()`, colapsar 3+ quebras em 2.
- Hashtags: `data.tags` **sem** as tags de distribuição, na ordem do
  frontmatter, prefixadas com `#`.
- `title` vem do frontmatter (não do HTML).

Pseudocódigo da travessia (recursiva, preserva ordem):

```ts
function nodeToText($: cheerio.CheerioAPI, node: cheerio.Element, siteUrl: string): string {
  if (node.type === "text") return $(node).text();

  const tag = node.tagName?.toLowerCase();

  if (!tag) return "";
  if (tag === "img" || tag === "figure" || tag === "script" || tag === "style") return "";
  if (tag === "br") return "\n";
  if (tag === "hr") return "\n";

  if (tag === "a") {
    const text = $(node).text().trim();
    const href = $(node).attr("href") ?? "";
    if (!href) return text;
    const url = href.startsWith("http") || href.startsWith("mailto:")
      ? href
      : `${siteUrl.replace(/\/$/, "")}/${href.replace(/^\//, "")}`;
    return `${text} (${url})`;
  }

  if (tag === "pre") {
    const code = $(node).find("code").first();
    return `${(code.length ? code.text() : $(node).text()).trim()}\n\n`;
  }

  if (tag === "code") return $(node).text();

  if (tag === "ul" || tag === "ol") {
    const items: string[] = [];
    $(node).children("li").each((i, li) => {
      const prefix = tag === "ol" ? `${i + 1}. ` : "- ";
      items.push(prefix + nodeToText($, li, siteUrl).trim());
    });
    return `${items.join("\n")}\n\n`;
  }

  if (tag === "table") {
    const rows: string[] = [];
    $(node).find("tr").each((_, tr) => {
      const cells = $(tr).find("th,td").map((_, c) => $(c).text().trim()).get();
      if (cells.length) rows.push(cells.join(" | "));
    });
    return `${rows.join("\n")}\n\n`;
  }

  const inner = $(node).contents().map((_, child) => nodeToText($, child, siteUrl)).get().join("");
  const block = ["p", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "div", "section"].includes(tag);
  return block ? `${inner.trim()}\n\n` : inner;
}
```

> `cheerio.Element` é o tipo do DOM virtual; se o `deno check` reclamar,
> usar `AnyNode` de `domhandler` (dependência transitiva do `cheerio`) ou
> tipar como `any` localizado.

> A saída **não** inclui `summary`. O §4 do `ARCHITECTURE.md` define: título,
> linha em branco, corpo, linha em branco, hashtags.

### 7.2 `index.ts`

Já especificado na §5.3. Regras:

- Arquivo ausente → índice vazio (`{ posts: {} }`).
- Escrita sempre com `2` espaços + `\n` final (diffs limpos).
- `isDelivered` só considera registro com `postId` não vazio.
- O índice é escrito **após cada publicação bem-sucedida**, não só no fim,
  para sobreviver a falha parcial.

### 7.3 `adapters/linkedin.ts`

Constantes:

```ts
const DEFAULT_API_BASE = "https://api.linkedin.com";
const LINKEDIN_VERSION = "202612"; // revisar trimestralmente (ARCHITECTURE §2.3)
const MAX_COMMENTARY = 3000;
const DEFAULT_RETRY_DELAYS_MS = [10_000, 60_000, 300_000];
```

`serialize(post)`:

```ts
const parts = [post.title.trim(), post.bodyText.trim()];
if (post.hashtags.length) parts.push(post.hashtags.join(" "));
return parts.filter(Boolean).join("\n\n");
```

`health()`:

- `GET {apiBase}/v2/userinfo` com `Authorization: Bearer`.
- `AbortSignal.timeout(10_000)`.
- Sucesso: 200 + `sub` → guarda `urn:li:person:{sub}` e retorna `true`.
- Qualquer outro caso → `false`.

`publish(text)`:

1. Valida `text.length > MAX_COMMENTARY` → `TerminalError`
   (`"LinkedIn: {n}/3000 caracteres"`).
2. Garante `authorUrn` (chama `health()` se ainda não resolvido).
3. Loop de tentativas: 1 + `retryDelaysMs.length` (padrão 4).
4. `POST {apiBase}/rest/posts` com headers:
   - `Authorization: Bearer <token>`
   - `Content-Type: application/json`
   - `Linkedin-Version: 202612`
   - `X-Restli-Protocol-Version: 2.0.0`
5. Body:

   ```json
   {
     "author": "urn:li:person:{sub}",
     "commentary": "<texto final>",
     "visibility": "PUBLIC",
     "content-delivery": { "feedContentDelivery": "MAIN_FEED" },
     "lifecycleState": "PUBLISHED",
     "isReshareDisabledByAuthor": false
   }
   ```

6. Resposta:
   - `201` → `x-restli-id` obrigatório; retorna
     `{ postId, url: "https://www.linkedin.com/feed/update/{postId}", deliveredAt }`.
   - `429` → `RetryableError` com `Retry-After` em ms (se maior que o delay
     local, usa o do header).
   - `401` → `TerminalError` com instrução de renovar
     `LINKEDIN_ACCESS_TOKEN` (fluxo 3-legged).
   - `403` → `TerminalError` ("escopo `w_member_social` ou autor do token").
   - `4xx` de conteúdo (400/422) → `TerminalError` com corpo truncado.
   - `5xx` / erro de rede → `RetryableError`.
7. `AbortSignal.timeout(30_000)` por tentativa.

Configuração por ambiente:

- `LINKEDIN_API_BASE` (default `https://api.linkedin.com`; apontar para o mock
  local na validação).
- `RETRY_DELAYS_MS` (default `"10000,60000,300000"`; usar `"0,0,0"` nos
  testes).

> **Nunca** logar o token. Logar apenas status, endpoint, duração e motivo.

### 7.4 `delivery.ts`

Fluxo:

```text
1. Ler env: SLUG, DRY_RUN, LINKEDIN_ACCESS_TOKEN, LINKEDIN_API_BASE,
   RETRY_DELAYS_MS, PUBLIC_DOMAIN, GITHUB_STEP_SUMMARY.
2. siteUrl = `https://${PUBLIC_DOMAIN ?? "ivanpsg.me"}`.
3. index = await readIndex().
4. adapters = { linkedin: new LinkedInAdapter(token) }.
5. candidatos = SLUG ? [SLUG] : listar `src/content/blog/*.mdx`.
6. Se !DRY_RUN e há candidatos: chamar health() uma vez por adapter em uso;
   se false → abortar com "token inválido/expirado".
7. Para cada candidato:
   a. ler MDX; parseFrontmatter.
   b. se !shouldDistribute(data) → log skip e continuar.
   c. ler `dist/blog/{slug}/index.html` (se ausente → erro terminal claro:
      "rode deno run build antes").
   d. converted = buildConvertedPost(...).
   e. para cada rede em converted.contentDeliveryTags:
      - adapter ausente → warn e continuar.
      - text = adapter.serialize(converted).
      - se DRY_RUN:
          * gravar `dist/dry-run/{slug}.{rede}.txt`.
          * log `{ event: "dry-run", slug, rede, chars }`.
          * **não** atualizar o índice.
      - senão:
          * se isDelivered → log skip (idempotência).
          * ref = await adapter.publish(text).
          * markDelivered(index, slug, rede, ref).
          * await writeIndex(index).
          * log `{ event: "published", slug, rede, ...ref }`.
8. Gerar step summary (tabela Markdown) e escrever em `$GITHUB_STEP_SUMMARY`
   (se existir) + stdout.
9. Se houve qualquer falha → exit 1; senão, exit 0.
```

Regras de resiliência:

- Falha de um post/rede não impede os demais: capturar erro, registrar, seguir.
- `health()` só é chamado se houver candidato e `DRY_RUN !== "true"`.
- `health() === false` → abortar antes de qualquer POST com mensagem
  "token inválido/expirado".
- `workflow_dispatch` com `slug` vazio → varredura completa.
- `slug` inexistente → erro terminal claro.

Formato do log (uma linha JSON por evento):

```json
{"ts":"2026-12-09T19:02:11.000Z","level":"info","event":"published","slug":"meu-post","rede":"linkedin","attempt":1,"status":201,"durationMs":842,"postId":"urn:li:share:...","url":"https://www.linkedin.com/feed/update/urn:li:share:..."}
```

Step summary (exemplo):

```markdown
## Distribuição — 2026-12-09T19:02:11Z

| Post | Rede | Status | URL / Erro |
|---|---|---|---|
| meu-post | linkedin | ✅ publicado | https://www.linkedin.com/feed/update/urn:li:share:... |
| outro-post | linkedin | ⏭️ já distribuído | — |
| terceiro-post | linkedin | ❌ falhou | LinkedIn: 3124/3000 caracteres |
```

---

## 8. Workflow `.github/workflows/delivery.yml`

```yaml
name: Distribuição para Redes Sociais

on:
  push:
    branches: [main]
    paths:
      - "src/content/blog/*.mdx"
  workflow_dispatch:
    inputs:
      slug:
        description: "Slug do post para redistribuir (vazio = varredura completa)"
        required: false
        type: string
        default: ""

permissions:
  contents: write

concurrency:
  group: delivery-main
  cancel-in-progress: false

jobs:
  delivery:
    # Publica só a partir da main, inclusive em workflow_dispatch (§9).
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Setup Deno
        uses: denoland/setup-deno@v2.0.4
        with:
          deno-version: "2.9.8"

      - name: Install dependencies
        run: deno install

      - name: Type check
        run: deno check src/content-delivery/delivery.ts

      - name: Test
        run: deno test --allow-read --allow-write --allow-env src/content-delivery/

      - name: Build site (HTML renderizado)
        run: deno run build
        env:
          PUBLIC_DOMAIN: ivanpsg.me

      - name: Delivery
        id: delivery
        env:
          LINKEDIN_ACCESS_TOKEN: ${{ secrets.LINKEDIN_ACCESS_TOKEN }}
          LINKEDIN_API_BASE: https://api.linkedin.com
          PUBLIC_DOMAIN: ivanpsg.me
          SLUG: ${{ inputs.slug }}
          DRY_RUN: ${{ vars.DISTRIBUTION_DRY_RUN || 'false' }}
          RETRY_DELAYS_MS: "10000,60000,300000"
        run: |
          deno run \
            --allow-net \
            --allow-read \
            --allow-write \
            --allow-env \
            src/content-delivery/delivery.ts

      - name: Upload content-delivery index
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: content-delivery-index
          path: src/content/blog/.content-delivery.json
          if-no-files-found: ignore

      # Mantém a idempotência entre runs. Só toca em .content-delivery.json.
      # O commit não re-dispara este workflow (paths = *.mdx) nem o deploy
      # ([skip ci]). Desative com a variável DISTRIBUTION_AUTO_COMMIT=false.
      - name: Commit content-delivery index
        if: success() && vars.DISTRIBUTION_AUTO_COMMIT != 'false'
        run: |
          if git diff --quiet -- src/content/blog/.content-delivery.json; then
            echo "Índice sem alterações."
            exit 0
          fi
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add src/content/blog/.content-delivery.json
          git commit -m "chore(content-delivery): registra distribuição [skip ci]"
          git push
```

Notas:

- `permissions: contents: write` é necessário apenas para o commit do índice.
- Se o autor preferir **zero push automático**, defina a variável de
  repositório `DISTRIBUTION_AUTO_COMMIT=false`. O índice atualizado continuará
  disponível como artifact para commit manual.
- O workflow de deploy (`deno-deploy.yml`) roda em qualquer push na `main`. O
  `[skip ci]` evita rebuild desnecessário. Alternativa opcional: adicionar
  `paths-ignore: ["src/content/blog/.content-delivery.json"]` ao deploy.

---

## 9. Testes (o que, como e por quê)

### 9.1 Estratégia

Testes unitários rápidos, sem rede real. `fetch` é substituído manualmente:

```ts
function withFetchMock(
  handler: (req: Request) => Response | Promise<Response>,
  fn: () => Promise<void>,
): Promise<void> {
  const original = globalThis.fetch;
  globalThis.fetch = ((input, init) => {
    const req = input instanceof Request ? input : new Request(input, init);
    return Promise.resolve(handler(req));
  }) as typeof fetch;
  return fn().finally(() => {
    globalThis.fetch = original;
  });
}
```

Comando:

```bash
deno test --allow-read --allow-write --allow-env src/content-delivery/
```

### 9.2 Cobertura mínima

| Arquivo | Teste | Por quê |
|---|---|---|
| `convert_test.ts` | gate aceita `draft:false` + tag | Garante que o caminho feliz distribui |
| `convert_test.ts` | gate rejeita `draft` ausente | Protege contra o default `false` do schema |
| `convert_test.ts` | gate rejeita `placeholder:true` | Protege placeholders |
| `convert_test.ts` | gate rejeita tag `instagram` | Só `linkedin` está ativo |
| `convert_test.ts` | hashtags filtram a tag de distribuição | `#linkedin` não deve aparecer |
| `convert_test.ts` | links viram `texto (url)` | Regra §4.1 |
| `convert_test.ts` | `<pre><code>` vira texto puro | Regra §4.1 |
| `convert_test.ts` | `<img>` é omitida | Regra §4.1 |
| `convert_test.ts` | listas viram `-`/`1.` | Legibilidade no LinkedIn |
| `convert_test.ts` | parágrafos preservam ordem | Contrato editorial |
| `index_test.ts` | índice ausente → vazio | Primeiro run |
| `index_test.ts` | `markDelivered` + `isDelivered` | Idempotência |
| `index_test.ts` | escrita + leitura round-trip | Persistência |
| `linkedin_test.ts` | `serialize` monta título/corpo/hashtags | Payload correto |
| `linkedin_test.ts` | `serialize` sem hashtags | Post sem tags temáticas |
| `linkedin_test.ts` | texto > 3000 → `TerminalError` | Valida §4.3 |
| `linkedin_test.ts` | 201 + `x-restli-id` → `RemotePostRef` | Contrato de sucesso |
| `linkedin_test.ts` | 201 sem `x-restli-id` → terminal | Resposta inválida |
| `linkedin_test.ts` | 401 → terminal com instrução | Renovação manual |
| `linkedin_test.ts` | 403 → terminal | Escopo |
| `linkedin_test.ts` | 400 → terminal (sem retry) | Conteúdo |
| `linkedin_test.ts` | 500 → retry e sucesso | Resiliência |
| `linkedin_test.ts` | 429 + `Retry-After` | Respeita header |
| `linkedin_test.ts` | headers obrigatórios enviados | Contrato da API |
| `linkedin_test.ts` | `health()` 200/401 | Validação de token |

### 9.3 Por que testar (explicação para o autor)

- **`convert.ts` é o coração editorial**: é ele que decide o que vira texto
  público no LinkedIn. Um bug aqui publica conteúdo errado. Os testes cobrem
  cada regra do §4 sem depender de rede.
- **`index.ts` é a memória do pipeline**: se a idempotência falhar, o mesmo
  post é publicado duas vezes. Os testes garantem leitura/escrita e o skip.
- **`linkedin.ts` é a única superfície de falha externa**: os testes mockam o
  HTTP para provar que retry, validação de tamanho e distinção entre erro
  terminal/retryável funcionam, sem gastar chamadas reais.
- **Custo**: todos rodam em milissegundos, sem `node_modules` extra além de
  `gray-matter`/`cheerio`.

---

## 10. Validação sem a API real

O fluxo é **real** (mesmo código, mesmos headers, mesmo body), mas aponta para
um destino simulado. Duas ferramentas:

### 10.1 Dry-run (sem HTTP algum)

```bash
DRY_RUN=true \
PUBLIC_DOMAIN=ivanpsg.me \
deno run --allow-net --allow-read --allow-write --allow-env \
  src/content-delivery/delivery.ts
```

Resultado:

- Payload final gravado em `dist/dry-run/{slug}.linkedin.txt` (ignorado pelo
  Git, pois `dist/` está no `.gitignore`).
- Logs JSON de `dry-run` com contagem de caracteres.
- Índice **não** é alterado.

Use para revisar o texto que iria ao LinkedIn e validar o gate.

### 10.2 Mock server (HTTP real, destino falso)

```bash
# terminal 1
deno run --allow-net src/content-delivery/testing/mock-linkedin.ts

# terminal 2
LINKEDIN_API_BASE=http://localhost:8787 \
LINKEDIN_ACCESS_TOKEN=mock-token \
PUBLIC_DOMAIN=ivanpsg.me \
RETRY_DELAYS_MS=0,0,0 \
deno run --allow-net --allow-read --allow-write --allow-env \
  src/content-delivery/delivery.ts
```

O mock:

- `GET /v2/userinfo` → `{ "sub": "mock-user-123" }`.
- `POST /rest/posts` → valida presença de `Linkedin-Version`,
  `X-Restli-Protocol-Version`, `Authorization` e do body; retorna `201` com
  `x-restli-id: urn:li:share:mock-{n}`.
- `GET /__payloads` → lista os payloads recebidos (inspeção).
- `GET /__reset` → limpa estado.

Código de referência (`src/content-delivery/testing/mock-linkedin.ts`):

```ts
const payloads: unknown[] = [];

Deno.serve({ port: 8787 }, async (req) => {
  const url = new URL(req.url);

  if (req.method === "GET" && url.pathname === "/v2/userinfo") {
    return Response.json({ sub: "mock-user-123" });
  }

  if (req.method === "POST" && url.pathname === "/rest/posts") {
    const required = [
      "linkedin-version",
      "x-restli-protocol-version",
      "authorization",
      "content-type",
    ];
    for (const header of required) {
      if (!req.headers.has(header)) {
        return new Response(`missing header: ${header}`, { status: 400 });
      }
    }
    const body = await req.json();
    if (!body.author || !body.commentary || body.visibility !== "PUBLIC") {
      return new Response("invalid body", { status: 400 });
    }
    payloads.push(body);
    return new Response(null, {
      status: 201,
      headers: { "x-restli-id": `urn:li:share:mock-${payloads.length}` },
    });
  }

  if (req.method === "GET" && url.pathname === "/__payloads") {
    return Response.json(payloads);
  }

  if (req.method === "POST" && url.pathname === "/__reset") {
    payloads.length = 0;
    return new Response(null, { status: 204 });
  }

  return new Response("not found", { status: 404 });
});
```

Isso exercita: `health()`, montagem do URN, headers, body, parsing de
`x-restli-id`, escrita do índice e idempotência (rodar duas vezes deve pular).

### 10.3 Checklist manual antes de pedir o token real

- [ ] `deno test ...` verde.
- [ ] `deno run build` gera `dist/blog/{slug}/index.html`.
- [ ] Dry-run mostra título, corpo e hashtags corretos (sem `#linkedin`).
- [ ] Mock server retorna 201 e o índice recebe `urn:li:share:mock-1`.
- [ ] Segunda execução contra o mock pula o post já distribuído.
- [ ] Post > 3000 chars falha com mensagem clara.
- [ ] Token ausente/inválido aborta com instrução de renovação.
- [ ] Nenhum segredo aparece nos logs.

---

## 11. Critérios de aceite

- [ ] `src/content-delivery/` existe com os 6 módulos + testes + mock.
- [ ] `deno check src/content-delivery/delivery.ts` passa.
- [ ] `deno test --allow-read --allow-write --allow-env src/content-delivery/` passa.
- [ ] `.github/workflows/delivery.yml` preenchido e sintaticamente válido.
- [ ] `src/content/blog/.content-delivery.json` versionado como `{ "posts": {} }`.
- [ ] `linkedin-primeiros-passos.mdx` tem `draft: true`.
- [ ] `package.json` inclui `gray-matter` e `cheerio`; `deno.lock` atualizado.
- [ ] Gate rejeita: `draft` ausente, `draft:true`, `placeholder:true`, sem tag
      de distribuição, tag `instagram`.
- [ ] Gate aceita: `draft:false` + `placeholder:false`/ausente + `linkedin`.
- [ ] Conversão segue a tabela do §7.1 (links, código, imagem, listas,
      hashtags).
- [ ] Adapter valida 3000 chars e distingue terminal/retryável.
- [ ] Dry-run e mock server funcionam sem tocar na API real.
- [ ] Nenhum `git push` foi executado pelo agente.
- [ ] `source` permanece no schema; `homelab` intacta.

---

## 12. Riscos e armadilhas

### 12.1 Default `draft: false` no schema Astro

O schema atual (`src/content.config.ts`) usa `default(false)`, enquanto o
`ARCHITECTURE.md` §3.1 pede `default(true)`. O pipeline **não usa** esse
schema: lê o frontmatter bruto e exige `draft === false` estrito. A correção do
default fica para a Fase 3, junto com a remoção de `source`. Enquanto isso, não
criar posts sem `draft` explícito.

### 12.2 Post `draft: false` mas sem HTML

Se `shouldDistribute` passar e `dist/blog/{slug}/index.html` não existir, o
erro deve dizer: "HTML não encontrado; rode `deno run build` antes". Isso pode
acontecer se o build falhar ou se o slug do arquivo divergir.

### 12.3 `article.case-content`

O seletor depende do template `src/pages/blog/[slug].astro` (linha 129:
`<article class="case-content">`). Se o template mudar, o fallback
`article` → `main` ainda funciona, mas o texto pode incluir navegação. Manter
o seletor específico como primário.

### 12.4 Acentos em hashtags

`#automação` e `#infra` são enviados literalmente. O LinkedIn aceita Unicode,
mas o comportamento de hyperlink pode variar. Não transliterar: o texto do
blog é o texto da rede (§4).

### 12.5 Token de 60 dias

O `health()` falha cedo com instrução de renovação. Não implementar refresh
sem MDP (§D5 do `ARCHITECTURE.md`). O passo a passo de renovação deve estar no
`README.md` (fora deste plano).

### 12.6 Commit do índice

O commit automático do índice é necessário para idempotência entre runs. Ele
só altera `.content-delivery.json`, então não re-dispara a distribuição
(`paths: *.mdx`) nem o deploy (`[skip ci]`). Para desligar, use
`DISTRIBUTION_AUTO_COMMIT=false`.

### 12.7 `fetch` mockado em testes

Sempre restaurar `globalThis.fetch` no `finally`. Testes que dependem de rede
real são proibidos.

### 12.8 `graceful degradation`

Se o LinkedIn falhar, o site já está no ar (deploy independente). O run falha
limpo, o step summary mostra o erro e o índice fica consistente. Não há retry
infinito.

---

## 13. Evolução planejada (fases 2–4)

Fases 2 e 3 compõem o MVP; a Fase 4 é pós-MVP.

| Fase | Entrega | Pré-requisito |
|---|---|---|
| 2 | Imagem no post (Images API) | Validar texto |
| 3 | Badge "Também no LinkedIn" | `.content-delivery.json` estável |
| 3 | Remover `source` + corrigir default `draft` | Posts reais substituírem placeholders |
| 4 | Campo `type` + templates | Pós-MVP |

Notificação por e-mail fica para o pós-MVP, fora das fases acima; depende de
credenciais SMTP.

### 13.1 Como adicionar uma rede (se decidido)

Não há compromisso de adicionar outra rede; o guia abaixo só se aplica se
essa decisão for tomada no futuro.

1. Criar `src/content-delivery/adapters/{rede}.ts` implementando
   `DistributorAdapter`.
2. Adicionar `{rede}: "{rede}"` em `DISTRIBUTION_TAGS` (`routes.ts`).
3. Registrar o adapter no mapa de `delivery.ts`.
4. Adicionar testes do novo adapter.

O workflow **não muda**.

---

## 14. Referências

- [`ARCHITECTURE.md`](../ARCHITECTURE.md) — fonte de verdade (§2.3, §3.3, §3.4,
  §4, §5, §6, §8.2, §9, §10).
- [`README.md`](../README.md) — visão geral e diagramas.
- LinkedIn Posts API: `POST https://api.linkedin.com/rest/posts`.
- LinkedIn UserInfo: `GET https://api.linkedin.com/v2/userinfo`.
- LinkedIn Images API (Fase 2): `POST /rest/images?action=initializeUpload`.
- [`COMMIT_POLICY.md`](./COMMIT_POLICY.md) — Conventional Commits em PT-BR.
