import { LOGOTYPE } from "./data.ts";

export const LENS_IDS = ["suporte", "dev", "automacao"] as const;

export type LensId = (typeof LENS_IDS)[number];

export const DEFAULT_LENS: LensId = "suporte";

export type ProjectType = "servico" | "software" | "pipeline";

export const PROJECT_TYPE_BY_LENS: Record<LensId, ProjectType> = {
  suporte: "servico",
  dev: "software",
  automacao: "pipeline",
};

export const PROJECT_TYPE_LABEL: Record<ProjectType, string> = {
  servico: "Serviço",
  software: "Software",
  pipeline: "Pipeline",
};

export interface LensCard {
  title: string;
  description: string;
  href: string;
}

export interface LensConfig {
  id: LensId;
  label: string;
  type: ProjectType;
  homeHref: string;
  projectsHref: string;
  seo: {
    title: string;
    description: string;
    image?: string;
  };
  painel: {
    title: string;
    limit: number;
    ctaLabel: string;
    ctaHref: string;
  };
  cards: LensCard[];
}

export const LENSES: Record<LensId, LensConfig> = {
  suporte: {
    id: "suporte",
    label: "Suporte",
    type: "servico",
    homeHref: "/suporte",
    projectsHref: "/suporte/projects",
    seo: {
      title: `Suporte — ${LOGOTYPE}`,
      description:
        "Serviços de infraestrutura e suporte documentados com processo, decisões e aprendizados.",
    },
    painel: {
      title: "Serviços em operação",
      limit: 4,
      ctaLabel: "Ver catálogo de serviços",
      ctaHref: "/suporte/projects",
    },
    cards: [
      {
        title: "Catálogo de projetos",
        description:
          "Inventário de serviços, software e automações, priorizado para Suporte.",
        href: "/suporte/projects",
      },
      {
        title: "Blog",
        description:
          "Cases técnicos e registros de processo, do problema ao aprendizado.",
        href: "/blog",
      },
    ],
  },
  dev: {
    id: "dev",
    label: "Dev",
    type: "software",
    homeHref: "/dev",
    projectsHref: "/dev/projects",
    seo: {
      title: `Dev — ${LOGOTYPE}`,
      description:
        "Software autoral e decisões de desenvolvimento documentadas com processo e aprendizado.",
    },
    painel: {
      title: "Software em produção",
      limit: 4,
      ctaLabel: "Ver catálogo de software",
      ctaHref: "/dev/projects",
    },
    cards: [
      {
        title: "Catálogo de projetos",
        description:
          "Inventário de serviços, software e automações, priorizado para Desenvolvimento.",
        href: "/dev/projects",
      },
      {
        title: "Blog",
        description:
          "Cases técnicos e registros de processo, do problema ao aprendizado.",
        href: "/blog",
      },
    ],
  },
  automacao: {
    id: "automacao",
    label: "Automação",
    type: "pipeline",
    homeHref: "/automacao",
    projectsHref: "/automacao/projects",
    seo: {
      title: `Automação — ${LOGOTYPE}`,
      description:
        "Pipelines e automações que removem trabalho manual, documentados com processo e aprendizado.",
    },
    painel: {
      title: "Pipelines em operação",
      limit: 4,
      ctaLabel: "Ver catálogo de automações",
      ctaHref: "/automacao/projects",
    },
    cards: [
      {
        title: "Catálogo de projetos",
        description:
          "Inventário de serviços, software e automações, priorizado para Automação.",
        href: "/automacao/projects",
      },
      {
        title: "Blog",
        description:
          "Cases técnicos e registros de processo, do problema ao aprendizado.",
        href: "/blog",
      },
    ],
  },
};

export function getLens(id: string | undefined): LensConfig {
  return LENSES[id as LensId] ?? LENSES[DEFAULT_LENS];
}

export function getLensFromPath(pathname: string): LensConfig {
  const [segment] = pathname.split("/").filter(Boolean);
  return getLens(segment);
}
