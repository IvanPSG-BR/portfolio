import {
  type LensId,
  PROJECT_TYPE_BY_LENS,
  type ProjectType,
} from "../lenses.ts";

export type ProjectStatus = "operacional" | "experimental" | "fora de serviço";

export type ProjectAccess = "public" | "private" | "none";

export interface ProjectCaseRef {
  id?: string;
  slug?: string;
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
      a.data.title.localeCompare(b.data.title, "pt-BR") ||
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

  const caseId = caseRef.id ?? caseRef.slug;

  if (!caseId) {
    throw new Error(
      `Case do projeto "${project.id}" sem id ou slug de referência.`,
    );
  }

  const post = posts.find((entry) => entry.id === caseId);

  if (!post) {
    throw new Error(
      `Case "${caseId}" do projeto "${project.id}" não existe na coleção blog.`,
    );
  }

  return post.data.draft ? undefined : `/blog/${post.id}`;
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
