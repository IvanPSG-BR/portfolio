import { collection, config, fields } from "@keystatic/core";
import { BLOG_SOURCES, SOURCE_LABEL } from "./src/lib/blog.ts";
import { PROJECT_TYPE_LABEL, PROJECT_TYPES } from "./src/lib/lenses.ts";
import { PROJECT_ACCESSES, PROJECT_STATUSES } from "./src/lib/projects.ts";

const ACCESS_LABEL: Record<(typeof PROJECT_ACCESSES)[number], string> = {
  public: "Público",
  private: "Privado",
  none: "Nenhum",
};

export default config({
  storage: {
    kind: "local",
  },
  collections: {
    blog: collection({
      label: "Blog",
      slugField: "title",
      path: "src/content/blog/*/",
      format: { contentField: "content" },
      schema: {
        title: fields.slug({
          name: { label: "Título", validation: { isRequired: true } },
        }),
        summary: fields.text({
          label: "Resumo",
          multiline: true,
          validation: { isRequired: true },
        }),
        publishedAt: fields.date({
          label: "Publicado em",
          validation: { isRequired: true },
        }),
        tags: fields.array(
          fields.text({ label: "Tag", validation: { isRequired: true } }),
          { label: "Tags", itemLabel: (props) => props.value },
        ),
        source: fields.select({
          label: "Origem",
          options: BLOG_SOURCES.map((value) => ({
            label: SOURCE_LABEL[value],
            value,
          })),
          defaultValue: "original",
        }),
        draft: fields.checkbox({ label: "Rascunho", defaultValue: true }),
        pinned: fields.checkbox({ label: "Fixado", defaultValue: false }),
        placeholder: fields.checkbox({
          label: "Placeholder",
          defaultValue: false,
        }),
        content: fields.mdx({ label: "Conteúdo" }),
      },
    }),
    projects: collection({
      label: "Projetos",
      slugField: "title",
      path: "src/content/projects/*",
      format: "json",
      entryLayout: "form",
      schema: {
        title: fields.slug({
          name: { label: "Título", validation: { isRequired: true } },
        }),
        summary: fields.text({
          label: "Resumo",
          multiline: true,
          validation: { isRequired: true },
        }),
        stack: fields.array(
          fields.text({
            label: "Tecnologia",
            validation: { isRequired: true },
          }),
          { label: "Stack", itemLabel: (props) => props.value },
        ),
        status: fields.select({
          label: "Status",
          options: PROJECT_STATUSES.map((value) => ({ label: value, value })),
          defaultValue: "operacional",
        }),
        type: fields.select({
          label: "Tipo",
          options: PROJECT_TYPES.map((value) => ({
            label: PROJECT_TYPE_LABEL[value],
            value,
          })),
          defaultValue: "servico",
        }),
        access: fields.select({
          label: "Acesso",
          options: PROJECT_ACCESSES.map((value) => ({
            label: ACCESS_LABEL[value],
            value,
          })),
          defaultValue: "none",
        }),
        url: fields.url({ label: "URL" }),
        repository: fields.url({ label: "Repositório" }),
        case: fields.relationship({
          label: "Case (post do blog)",
          collection: "blog",
        }),
        publishedAt: fields.date({
          label: "Publicado em",
          validation: { isRequired: true },
        }),
        pinned: fields.checkbox({ label: "Fixado", defaultValue: false }),
        placeholder: fields.checkbox({
          label: "Placeholder",
          defaultValue: false,
        }),
      },
    }),
  },
});
