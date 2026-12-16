import assert from "node:assert/strict";
import {
  type BlogEntryLike,
  getAccessHref,
  getAccessNote,
  getCaseHref,
  getProjectTitle,
  type ProjectEntryLike,
  sortProjects,
  validateProjectRules,
} from "./projects.ts";

function project(
  id: string,
  overrides: Partial<ProjectEntryLike["data"]> = {},
): ProjectEntryLike {
  return {
    id,
    data: {
      title: id,
      summary: "Resumo",
      stack: [],
      status: "operacional",
      type: "servico",
      access: "none",
      publishedAt: new Date("2026-01-01T00:00:00Z"),
      pinned: false,
      placeholder: false,
      ...overrides,
    },
  };
}

function post(id: string, draft = false): BlogEntryLike {
  return { id, data: { draft } };
}

Deno.test("ordena o tipo correspondente à lente primeiro sem esconder os demais", () => {
  const entries = [
    project("software", { type: "software", title: "site" }),
    project("servico", { type: "servico", title: "servidor" }),
    project("pipeline", { type: "pipeline", title: "posts" }),
  ];

  const sorted = sortProjects(entries, "suporte");

  assert.equal(sorted.length, 3);
  assert.equal(sorted[0].id, "servico");
  assert.deepEqual(
    sorted.slice(1).map((entry) => entry.data.type).sort(),
    ["pipeline", "software"],
  );
});

Deno.test("ordena por pinned, status, título, data e id dentro do grupo", () => {
  const entries = [
    project("a", {
      title: "B",
      status: "experimental",
      pinned: true,
    }),
    project("b", {
      title: "A",
      status: "operacional",
      pinned: true,
    }),
    project("c", {
      title: "A",
      status: "operacional",
      publishedAt: new Date("2026-02-01T00:00:00Z"),
    }),
    project("d", {
      title: "A",
      status: "operacional",
      publishedAt: new Date("2026-03-01T00:00:00Z"),
    }),
    project("e", {
      title: "A",
      status: "operacional",
      publishedAt: new Date("2026-03-01T00:00:00Z"),
    }),
  ];

  const sorted = sortProjects(entries, "suporte");

  assert.deepEqual(
    sorted.map((entry) => entry.id),
    ["b", "a", "d", "e", "c"],
  );
});

Deno.test("ordena status operacional antes de experimental e fora de serviço", () => {
  const entries = [
    project("fora", { status: "fora de serviço" }),
    project("experimental", { status: "experimental" }),
    project("operacional", { status: "operacional" }),
  ];

  const sorted = sortProjects(entries, "suporte");

  assert.deepEqual(
    sorted.map((entry) => entry.id),
    ["operacional", "experimental", "fora"],
  );
});

Deno.test("não remove projetos de outras lentes", () => {
  const entries = [
    project("dev", { type: "software" }),
    project("automacao", { type: "pipeline" }),
  ];

  const sorted = sortProjects(entries, "dev");

  assert.equal(sorted[0].id, "dev");
  assert.equal(sorted.length, 2);
});

Deno.test("case publicado gera link; rascunho não gera botão", () => {
  const published = project("publicado", {
    case: { id: "case-publicado", collection: "blog" },
  });
  const draft = project("rascunho", {
    case: { id: "case-rascunho", collection: "blog" },
  });
  const posts = [post("case-publicado"), post("case-rascunho", true)];

  assert.equal(getCaseHref(published, posts), "/blog/case-publicado");
  assert.equal(getCaseHref(draft, posts), undefined);
});

Deno.test("case inexistente falha com erro explícito", () => {
  const entry = project("quebrado", {
    case: { id: "nao-existe", collection: "blog" },
  });

  assert.throws(
    () => getCaseHref(entry, []),
    /Case "nao-existe" do projeto "quebrado" não existe/,
  );
});

Deno.test("acesso público expõe URL; privado e nenhum não expõem", () => {
  const publicEntry = project("publico", {
    access: "public",
    url: "https://exemplo.ivanpsg.me",
  });
  const privateEntry = project("privado", {
    access: "private",
    url: "https://nao-deve-vazar.ivanpsg.me",
    status: "operacional",
  });
  const noneEntry = project("nenhum", {
    access: "none",
    url: "https://nao-deve-vazar.ivanpsg.me",
  });

  assert.equal(getAccessHref(publicEntry), "https://exemplo.ivanpsg.me");
  assert.equal(getAccessHref(privateEntry), undefined);
  assert.equal(getAccessHref(noneEntry), undefined);
  assert.equal(getAccessNote(privateEntry), "operacional · acesso restrito");
  assert.equal(getAccessNote(publicEntry), undefined);
  assert.equal(getAccessNote(noneEntry), undefined);
});

Deno.test("prefixo do título é derivado do type", () => {
  assert.equal(
    getProjectTitle(project("servico", { title: "servidor" })),
    "Implantação do servidor",
  );
  assert.equal(
    getProjectTitle(
      project("software", { type: "software", title: "portfólio" }),
    ),
    "Desenvolvimento do portfólio",
  );
  assert.equal(
    getProjectTitle(project("pipeline", { type: "pipeline", title: "posts" })),
    "Automação de posts",
  );
});

Deno.test("título guarda só o nome do projeto, sem prefixo hardcoded", () => {
  const issues = validateProjectRules({
    title: "Implantação do app",
    type: "servico",
    access: "none",
  });

  assert.equal(issues.length, 1);
  assert.equal(issues[0].path, "title");
  assert.match(issues[0].message, /prefixo/);
});

Deno.test("acesso público exige URL http(s)", () => {
  const semUrl = validateProjectRules({
    title: "app",
    type: "servico",
    access: "public",
  });

  assert.equal(semUrl.length, 1);
  assert.equal(semUrl[0].path, "url");

  const esquemaInvalido = validateProjectRules({
    title: "app",
    type: "servico",
    access: "public",
    url: "javascript:alert(1)",
  });

  assert.equal(esquemaInvalido.length, 1);
  assert.equal(esquemaInvalido[0].path, "url");

  const valido = validateProjectRules({
    title: "app",
    type: "servico",
    access: "public",
    url: "https://exemplo.ivanpsg.me",
  });

  assert.deepEqual(valido, []);
});

Deno.test("repositório opcional deve usar http(s)", () => {
  const invalido = validateProjectRules({
    title: "app",
    type: "servico",
    access: "none",
    repository: "git@github.com:IvanPSG-BR/portfolio-suporte.git",
  });

  assert.equal(invalido.length, 1);
  assert.equal(invalido[0].path, "repository");

  const valido = validateProjectRules({
    title: "app",
    type: "servico",
    access: "none",
    repository: "https://github.com/IvanPSG-BR/portfolio-suporte",
  });

  assert.deepEqual(valido, []);
});
