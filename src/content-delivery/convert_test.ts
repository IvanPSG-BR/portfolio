import assert from "node:assert/strict";
import {
  buildConvertedPost,
  contentDeliveryTagsOf,
  parseFrontmatter,
  type PostFrontmatter,
  shouldDistribute,
} from "./convert.ts";

const baseData: PostFrontmatter = {
  title: "Meu post",
  tags: ["homelab", "linkedin"],
  draft: false,
};

function page(body: string): string {
  return `<html><body><main><article class="case-content">${body}</article></main></body></html>`;
}

Deno.test("gate aceita draft:false com tag de distribuição", () => {
  assert.ok(shouldDistribute(baseData));
  assert.ok(shouldDistribute({ ...baseData, placeholder: false }));
});

Deno.test("gate rejeita draft ausente", () => {
  const data: PostFrontmatter = {
    title: "Meu post",
    tags: ["homelab", "linkedin"],
  };
  assert.ok(!shouldDistribute(data));
});

Deno.test("gate rejeita draft:true", () => {
  assert.ok(!shouldDistribute({ ...baseData, draft: true }));
});

Deno.test("gate rejeita placeholder:true", () => {
  assert.ok(!shouldDistribute({ ...baseData, placeholder: true }));
});

Deno.test("gate rejeita tag de rede sem adaptador ativo", () => {
  assert.ok(
    !shouldDistribute({ ...baseData, tags: ["homelab", "instagram"] }),
  );
  assert.ok(!shouldDistribute({ ...baseData, tags: [] }));
});

Deno.test("parseFrontmatter expõe draft apenas quando escrito", () => {
  const semDraft = parseFrontmatter("---\ntitle: Teste\ntags: []\n---\nCorpo");
  const comDraft = parseFrontmatter(
    "---\ntitle: Teste\ntags: []\ndraft: false\n---\nCorpo",
  );

  assert.equal(semDraft.data.draft, undefined);
  assert.equal(comDraft.data.draft, false);
  assert.equal(comDraft.content, "Corpo");
});

Deno.test("hashtags excluem a tag de distribuição e mantêm a ordem", () => {
  const post = buildConvertedPost(
    "meu-post",
    { ...baseData, tags: ["homelab", "linkedin", "infra"] },
    page("<p>Corpo</p>"),
    "https://ivanpsg.me",
  );

  assert.deepEqual(post.hashtags, ["#homelab", "#infra"]);
  assert.deepEqual(post.contentDeliveryTags, ["linkedin"]);
});

Deno.test("links viram texto com URL absoluta", () => {
  const post = buildConvertedPost(
    "meu-post",
    baseData,
    page(
      '<p>Veja <a href="/blog/outro/">o outro</a> e <a href="https://rsync.samba.org">o rsync</a> ou <a href="mailto:eu@example.com">e-mail</a>.</p>',
    ),
    "https://ivanpsg.me/",
  );

  assert.equal(
    post.bodyText,
    "Veja o outro (https://ivanpsg.me/blog/outro/) e o rsync (https://rsync.samba.org) ou e-mail (mailto:eu@example.com).",
  );
});

Deno.test("pre/code viram texto puro sem destaque", () => {
  const post = buildConvertedPost(
    "meu-post",
    baseData,
    page("<pre><code>const x = 1;\nconsole.log(x);</code></pre>"),
    "https://ivanpsg.me",
  );

  assert.equal(post.bodyText, "const x = 1;\nconsole.log(x);");
});

Deno.test("imagens e figures são omitidas", () => {
  const post = buildConvertedPost(
    "meu-post",
    baseData,
    page(
      '<p>Antes</p><figure><img src="/x.png" alt="x"><figcaption>Legenda</figcaption></figure><p>Depois</p>',
    ),
    "https://ivanpsg.me",
  );

  assert.equal(post.bodyText, "Antes\n\nDepois");
});

Deno.test("listas viram marcadores e numeração", () => {
  const post = buildConvertedPost(
    "meu-post",
    baseData,
    page(
      "<ul><li>um</li><li>dois</li></ul><ol><li>primeiro</li><li>segundo</li></ol>",
    ),
    "https://ivanpsg.me",
  );

  assert.equal(post.bodyText, "- um\n- dois\n\n1. primeiro\n2. segundo");
});

Deno.test("parágrafos preservam a ordem do conteúdo", () => {
  const post = buildConvertedPost(
    "meu-post",
    baseData,
    page("<p>Primeiro</p><h2>Seção</h2><p>Segundo</p>"),
    "https://ivanpsg.me",
  );

  assert.equal(post.bodyText, "Primeiro\n\nSeção\n\nSegundo");
});

Deno.test("tabelas são achatadas em linhas de células", () => {
  const post = buildConvertedPost(
    "meu-post",
    baseData,
    page(
      "<table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>",
    ),
    "https://ivanpsg.me",
  );

  assert.equal(post.bodyText, "A | B\n1 | 2");
});

Deno.test("conversão usa o título do frontmatter, não o h1 do HTML", () => {
  const post = buildConvertedPost(
    "meu-post",
    baseData,
    page("<h1>Título no HTML</h1><p>Corpo</p>"),
    "https://ivanpsg.me",
  );

  assert.equal(post.title, "Meu post");
  assert.equal(post.bodyText, "Título no HTML\n\nCorpo");
});

Deno.test("fallback usa <article> quando a classe case-content não existe", () => {
  const html =
    "<html><body><main><article><p>Conteúdo</p></article></main></body></html>";
  const post = buildConvertedPost(
    "meu-post",
    baseData,
    html,
    "https://ivanpsg.me",
  );

  assert.equal(post.bodyText, "Conteúdo");
});

Deno.test("contentDeliveryTagsOf filtra apenas tags do vocabulário", () => {
  assert.deepEqual(
    contentDeliveryTagsOf(["homelab", "linkedin", "instagram"]),
    ["linkedin"],
  );
});
