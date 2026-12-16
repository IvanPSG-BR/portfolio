import {
  type LensId,
  PROJECT_TYPE_BY_LENS,
  type ProjectType,
} from "../lib/lenses.ts";
import { WEBSITE } from "../data.ts";

export const PROJECT_STATUSES = [
  "operacional",
  "experimental",
  "fora de serviço",
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_ACCESSES = ["public", "private", "none"] as const;

export type ProjectAccess = (typeof PROJECT_ACCESSES)[number];

export interface ProjectCaseRef {
  id: string;
  collection: string;
}

export interface ProjectData {
  title: string;
  summary: string;
  stack: string[];
  status: ProjectStatus;
  type: ProjectType;
  access: ProjectAccess;
  url?: string;
  repository?: string;
  case?: ProjectCaseRef;
  publishedAt: Date;
  pinned: boolean;
  placeholder: boolean;
}

export interface ProjectEntryLike {
  id: string;
  data: ProjectData;
}

export interface BlogEntryLike {
  id: string;
  data: {
    draft: boolean;
  };
}

const STATUS_RANK: Record<ProjectStatus, number> = {
  operacional: 0,
  experimental: 1,
  "fora de serviço": 2,
};

export const PROJECT_TITLE_PREFIX: Record<ProjectType, string> = {
  servico: "Implantação do",
  software: "Desenvolvimento do",
  pipeline: "Automação de",
};

const TITLE_VERBS = ["Implantação", "Desenvolvimento", "Automação"];

const HTTP_URL = /^https?:\/\//;

export interface ProjectRuleIssue {
  path: "title" | "url" | "repository";
  message: string;
}

export function getProjectTitle(project: ProjectEntryLike): string {
  return `${PROJECT_TITLE_PREFIX[project.data.type]} ${project.data.title}`;
}

export function validateProjectRules(data: {
  title: string;
  type: ProjectType;
  access: ProjectAccess;
  url?: string;
  repository?: string;
}): ProjectRuleIssue[] {
  const issues: ProjectRuleIssue[] = [];

  if (!data.title.trim()) {
    issues.push({
      path: "title",
      message: "Título do projeto não pode ser vazio.",
    });
  }

  if (TITLE_VERBS.some((verb) => data.title.startsWith(`${verb} `))) {
    issues.push({
      path: "title",
      message:
        `Título deve conter só o nome do projeto; o prefixo é derivado do type "${data.type}".`,
    });
  }

  if (data.access === "public" && !data.url) {
    issues.push({
      path: "url",
      message: "Projeto com acesso público exige uma URL.",
    });
  }

  if (data.url && !HTTP_URL.test(data.url)) {
    issues.push({
      path: "url",
      message: "URL de acesso deve usar http ou https.",
    });
  }

  if (data.repository && !HTTP_URL.test(data.repository)) {
    issues.push({
      path: "repository",
      message: "URL do repositório deve usar http ou https.",
    });
  }

  return issues;
}

export function sortProjects<T extends ProjectEntryLike>(
  entries: readonly T[],
  lensId: LensId,
): T[] {
  const targetType = PROJECT_TYPE_BY_LENS[lensId];

  return [...entries].sort((a, b) => {
    const groupA = a.data.type === targetType ? 0 : 1;
    const groupB = b.data.type === targetType ? 0 : 1;

    return (
      groupA - groupB ||
      Number(b.data.pinned) - Number(a.data.pinned) ||
      STATUS_RANK[a.data.status] - STATUS_RANK[b.data.status] ||
      getProjectTitle(a).localeCompare(getProjectTitle(b), WEBSITE.locale) ||
      b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf() ||
      a.id.localeCompare(b.id)
    );
  });
}

export function getCaseHref(
  project: ProjectEntryLike,
  posts: readonly BlogEntryLike[],
): string | undefined {
  const caseRef = project.data.case;

  if (!caseRef) {
    return undefined;
  }

  const post = posts.find((entry) => entry.id === caseRef.id);

  if (!post) {
    throw new Error(
      `Case "${caseRef.id}" do projeto "${project.id}" não existe na coleção blog.`,
    );
  }

  return post.data.draft ? undefined : `${WEBSITE.routes.blog}/${post.id}`;
}

export function getAccessHref(project: ProjectEntryLike): string | undefined {
  if (project.data.access !== "public") {
    return undefined;
  }

  return project.data.url;
}

export function getAccessNote(project: ProjectEntryLike): string | undefined {
  if (project.data.access !== "private") {
    return undefined;
  }

  return `${project.data.status} · acesso restrito`;
}
