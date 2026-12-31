import assert from "node:assert/strict";
import { listCandidateSlugs, postSourcePath } from "./delivery.ts";

async function withBlogDir(fn: (dir: string) => Promise<void>) {
  const dir = await Deno.makeTempDir();
  try {
    await Deno.mkdir(`${dir}/post-b`, { recursive: true });
    await Deno.writeTextFile(`${dir}/post-b/index.mdx`, "conteúdo");
    await Deno.mkdir(`${dir}/post-a/assets`, { recursive: true });
    await Deno.writeTextFile(`${dir}/post-a/index.mdx`, "conteúdo");
    await Deno.mkdir(`${dir}/sem-post`, { recursive: true });
    await Deno.writeTextFile(`${dir}/solta.mdx`, "conteúdo");
    await Deno.writeTextFile(`${dir}/.content-delivery.json`, "{}");
    await fn(dir);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
}

Deno.test("lista apenas pastas com index.mdx, em ordem", async () => {
  await withBlogDir(async (dir) => {
    assert.deepEqual(await listCandidateSlugs(undefined, dir), [
      "post-a",
      "post-b",
    ]);
  });
});

Deno.test("slug explícito aponta para a pasta do post", async () => {
  await withBlogDir(async (dir) => {
    assert.equal(postSourcePath("post-a", dir), `${dir}/post-a/index.mdx`);
    assert.deepEqual(await listCandidateSlugs("post-a", dir), ["post-a"]);
  });
});

Deno.test("slug explícito rejeita traversal e post ausente", async () => {
  await withBlogDir(async (dir) => {
    await assert.rejects(
      () => listCandidateSlugs("../fora", dir),
      /Slug inválido/,
    );
    await assert.rejects(
      () => listCandidateSlugs("nao-existe", dir),
      /Post não encontrado/,
    );
  });
});
