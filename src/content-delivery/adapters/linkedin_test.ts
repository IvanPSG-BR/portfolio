import assert from "node:assert/strict";
import { LinkedInAdapter, type LinkedInAdapterOptions } from "./linkedin.ts";
import { type ConvertedPost, RetryableError, TerminalError } from "./types.ts";

const post: ConvertedPost = {
  slug: "meu-post",
  title: "Meu post",
  bodyText: "Corpo do post.",
  hashtags: ["#homelab", "#infra"],
  contentDeliveryTags: ["linkedin"],
};

function newAdapter(
  options: Partial<LinkedInAdapterOptions> = {},
): LinkedInAdapter {
  return new LinkedInAdapter("test-token", {
    apiBase: "https://mock.linkedin.local",
    retryDelaysMs: [0, 0, 0],
    logger: () => {},
    sleep: async () => {},
    ...options,
  });
}

async function withFetchMock(
  handler: (req: Request) => Response | Promise<Response>,
  fn: () => Promise<void>,
): Promise<void> {
  const original = globalThis.fetch;
  globalThis.fetch = (async (input, init) => {
    const req = input instanceof Request ? input : new Request(input, init);
    return await handler(req);
  }) as typeof fetch;
  try {
    await fn();
  } finally {
    globalThis.fetch = original;
  }
}

function isHealth(req: Request): boolean {
  return new URL(req.url).pathname === "/v2/userinfo";
}

Deno.test("serialize monta título, corpo e hashtags", () => {
  const text = newAdapter().serialize({
    ...post,
    title: "  Meu post  ",
    bodyText: "  Corpo do post.  ",
  });

  assert.equal(text, "Meu post\n\nCorpo do post.\n\n#homelab #infra");
});

Deno.test("serialize funciona sem hashtags", () => {
  const text = newAdapter().serialize({ ...post, hashtags: [] });
  assert.equal(text, "Meu post\n\nCorpo do post.");
});

Deno.test("texto acima de 3000 caracteres falha antes do POST", async () => {
  let calls = 0;
  await withFetchMock((_req) => {
    calls++;
    return new Response(null, { status: 201 });
  }, async () => {
    await assert.rejects(
      () => newAdapter().publish("a".repeat(3001)),
      (err: unknown) =>
        err instanceof TerminalError && err.message.includes("3001/3000"),
    );
  });
  assert.equal(calls, 0);
});

Deno.test("201 com x-restli-id retorna RemotePostRef", async () => {
  await withFetchMock((req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    return new Response(null, {
      status: 201,
      headers: { "x-restli-id": "urn:li:share:123" },
    });
  }, async () => {
    const ref = await newAdapter().publish("texto");

    assert.equal(ref.postId, "urn:li:share:123");
    assert.equal(
      ref.url,
      "https://www.linkedin.com/feed/update/urn:li:share:123",
    );
    assert.ok(!Number.isNaN(Date.parse(ref.deliveredAt)));
  });
});

Deno.test("201 sem x-restli-id é erro terminal", async () => {
  await withFetchMock((req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    return new Response(null, { status: 201 });
  }, async () => {
    await assert.rejects(
      () => newAdapter().publish("texto"),
      (err: unknown) =>
        err instanceof TerminalError && err.message.includes("x-restli-id"),
    );
  });
});

Deno.test("401 é terminal com instrução de renovação", async () => {
  await withFetchMock((req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    return new Response("unauthorized", { status: 401 });
  }, async () => {
    await assert.rejects(
      () => newAdapter().publish("texto"),
      (err: unknown) =>
        err instanceof TerminalError &&
        err.message.includes("LINKEDIN_ACCESS_TOKEN"),
    );
  });
});

Deno.test("403 é terminal com diagnóstico de escopo", async () => {
  await withFetchMock((req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    return new Response("forbidden", { status: 403 });
  }, async () => {
    await assert.rejects(
      () => newAdapter().publish("texto"),
      (err: unknown) =>
        err instanceof TerminalError &&
        err.message.includes("w_member_social"),
    );
  });
});

Deno.test("400 é terminal e não faz retry", async () => {
  let postCalls = 0;
  await withFetchMock((req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    postCalls++;
    return new Response("FIELD_LENGTH_TOO_LONG", { status: 400 });
  }, async () => {
    await assert.rejects(
      () => newAdapter().publish("texto"),
      (err: unknown) =>
        err instanceof TerminalError &&
        err.message.includes("FIELD_LENGTH_TOO_LONG"),
    );
  });
  assert.equal(postCalls, 1);
});

Deno.test("500 é retryável e pode ter sucesso na tentativa seguinte", async () => {
  let postCalls = 0;
  await withFetchMock((req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    postCalls++;
    if (postCalls === 1) return new Response("boom", { status: 500 });
    return new Response(null, {
      status: 201,
      headers: { "x-restli-id": "urn:li:share:500" },
    });
  }, async () => {
    const ref = await newAdapter().publish("texto");
    assert.equal(ref.postId, "urn:li:share:500");
  });
  assert.equal(postCalls, 2);
});

Deno.test("429 respeita Retry-After quando maior que o backoff local", async () => {
  const sleeps: number[] = [];
  let postCalls = 0;

  await withFetchMock((req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    postCalls++;
    if (postCalls === 1) {
      return new Response("slow down", {
        status: 429,
        headers: { "Retry-After": "1" },
      });
    }
    return new Response(null, {
      status: 201,
      headers: { "x-restli-id": "urn:li:share:429" },
    });
  }, async () => {
    const adapter = newAdapter({
      sleep: (ms) => {
        sleeps.push(ms);
        return Promise.resolve();
      },
    });
    const ref = await adapter.publish("texto");
    assert.equal(ref.postId, "urn:li:share:429");
  });

  assert.deepEqual(sleeps, [1000]);
});

Deno.test("erro de rede é retryável", async () => {
  let postCalls = 0;
  await withFetchMock((req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    postCalls++;
    if (postCalls === 1) throw new Error("network down");
    return new Response(null, {
      status: 201,
      headers: { "x-restli-id": "urn:li:share:net" },
    });
  }, async () => {
    const ref = await newAdapter().publish("texto");
    assert.equal(ref.postId, "urn:li:share:net");
  });
  assert.equal(postCalls, 2);
});

Deno.test("headers e body seguem o contrato da Posts API", async () => {
  let headers: Headers | undefined;
  let body: Record<string, unknown> | undefined;

  await withFetchMock(async (req) => {
    if (isHealth(req)) return Response.json({ sub: "mock-user-123" });
    headers = req.headers;
    body = await req.json();
    return new Response(null, {
      status: 201,
      headers: { "x-restli-id": "urn:li:share:headers" },
    });
  }, async () => {
    await newAdapter().publish("texto final");
  });

  assert.equal(headers?.get("authorization"), "Bearer test-token");
  assert.equal(headers?.get("content-type"), "application/json");
  assert.equal(headers?.get("linkedin-version"), "202611");
  assert.equal(headers?.get("x-restli-protocol-version"), "2.0.0");

  assert.deepEqual(body, {
    author: "urn:li:person:mock-user-123",
    commentary: "texto final",
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  });
});

Deno.test("health valida 200 e reaproveita o URN do autor", async () => {
  let healthCalls = 0;
  let author: unknown;

  await withFetchMock(async (req) => {
    if (isHealth(req)) {
      healthCalls++;
      return Response.json({ sub: "mock-user-123" });
    }
    const body = await req.json();
    author = body.author;
    return new Response(null, {
      status: 201,
      headers: { "x-restli-id": "urn:li:share:health" },
    });
  }, async () => {
    const adapter = newAdapter();
    assert.equal(await adapter.health(), true);
    await adapter.publish("texto");
  });

  assert.equal(healthCalls, 1);
  assert.equal(author, "urn:li:person:mock-user-123");
});

Deno.test("health retorna false em 401", async () => {
  await withFetchMock(
    () => new Response(null, { status: 401 }),
    async () => {
      assert.equal(await newAdapter().health(), false);
    },
  );
});

Deno.test("publish aborta quando health falha", async () => {
  await withFetchMock(
    () => new Response(null, { status: 401 }),
    async () => {
      await assert.rejects(
        () => newAdapter().publish("texto"),
        (err: unknown) =>
          err instanceof TerminalError &&
          err.message.includes("LINKEDIN_ACCESS_TOKEN"),
      );
    },
  );
});

Deno.test("RetryableError expõe retryAfterMs", () => {
  const err = new RetryableError("rate limit", 5000);
  assert.equal(err.retryAfterMs, 5000);
  assert.equal(err.name, "RetryableError");
});
