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

    const body = await req.json() as {
      author?: string;
      commentary?: string;
      visibility?: string;
    };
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
