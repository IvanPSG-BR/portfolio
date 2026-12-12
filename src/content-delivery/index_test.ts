import assert from "node:assert/strict";
import type { RemotePostRef } from "./adapters/types.ts";
import {
  type ContentDeliveryIndex,
  isDelivered,
  markDelivered,
  readIndex,
  writeIndex,
} from "./index.ts";

const ref: RemotePostRef = {
  postId: "urn:li:share:123",
  url: "https://www.linkedin.com/feed/update/urn:li:share:123",
  deliveredAt: "2026-12-09T19:02:11Z",
};

async function withTempPath(fn: (path: string) => Promise<void>) {
  const dir = await Deno.makeTempDir();
  try {
    await fn(`${dir}/.content-delivery.json`);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
}

Deno.test("índice ausente vira índice vazio", async () => {
  await withTempPath(async (path) => {
    assert.deepEqual(await readIndex(path), { posts: {} });
  });
});

Deno.test("markDelivered registra e isDelivered reconhece", () => {
  const index: ContentDeliveryIndex = { posts: {} };
  assert.equal(isDelivered(index, "meu-post", "linkedin"), false);

  markDelivered(index, "meu-post", "linkedin", ref);

  assert.equal(isDelivered(index, "meu-post", "linkedin"), true);
  assert.equal(isDelivered(index, "meu-post", "instagram"), false);
  assert.equal(isDelivered(index, "outro-post", "linkedin"), false);
});

Deno.test("isDelivered ignora registro sem postId", () => {
  const index: ContentDeliveryIndex = {
    posts: {
      "meu-post": {
        linkedin: { ...ref, postId: "" },
      },
    },
  };

  assert.equal(isDelivered(index, "meu-post", "linkedin"), false);
});

Deno.test("escrita e leitura do índice preservam os dados", async () => {
  await withTempPath(async (path) => {
    const index: ContentDeliveryIndex = { posts: {} };
    markDelivered(index, "meu-post", "linkedin", ref);

    await writeIndex(index, path);
    const lido = await readIndex(path);

    assert.deepEqual(lido, index);
    assert.equal(isDelivered(lido, "meu-post", "linkedin"), true);
  });
});

Deno.test("escrita usa dois espaços e quebra de linha final", async () => {
  await withTempPath(async (path) => {
    await writeIndex({ posts: {} }, path);
    assert.equal(await Deno.readTextFile(path), '{\n  "posts": {}\n}\n');
  });
});
