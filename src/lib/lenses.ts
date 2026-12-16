import { USER } from "../data.ts";

export const LENS_IDS = ["suporte", "dev", "automacao"] as const;

export type LensId = (typeof LENS_IDS)[number];

export const DEFAULT_LENS: LensId = "suporte";

export const PROJECT_TYPES = ["servico", "software", "pipeline"] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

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

interface LensCardSeed {
  title: string;
  description: string;
  target: "projects" | "blog";
}

interface LensSeed {
  label: string;
  type: ProjectType;
  seo: LensConfig["seo"];
  painel: Omit<LensConfig["painel"], "ctaHref">;
  cards: LensCardSeed[];
}

function defineLens(id: LensId, seed: LensSeed): LensConfig {
  const homeHref = `/${id}`;
  const projectsHref = `/${id}/projetos`;

  return {
    ...seed,
    id,
    homeHref,
    projectsHref,
    painel: { ...seed.painel, ctaHref: projectsHref },
    cards: seed.cards.map(({ target, ...card }) => ({
      ...card,
      href: target === "projects" ? projectsHref : "/blog",
    })),
  };
}

export const LENSES: Record<LensId, LensConfig> = {
  suporte: defineLens("suporte", {
    label: "Suporte",
    type: "servico",
    seo: {
      title: `Suporte — ${USER.logotype}`,
      description:
        "Serviços de infraestrutura e suporte documentados com processo, decisões e aprendizados.",
    },
    painel: {
      title: "Serviços em operação",
      limit: 4,
      ctaLabel: "Ver catálogo de serviços",
    },
    cards: [
      {
        title: "Catálogo de projetos",
        description:
          "Inventário de serviços, software e automações, priorizado para Suporte.",
        target: "projects",
      },
      {
        title: "Blog",
        description:
          "Cases técnicos e registros de processo, do problema ao aprendizado.",
        target: "blog",
      },
    ],
  }),
  dev: defineLens("dev", {
    label: "Dev",
    type: "software",
    seo: {
      title: `Dev — ${USER.logotype}`,
      description:
        "Software autoral e decisões de desenvolvimento documentadas com processo e aprendizado.",
    },
    painel: {
      title: "Software em produção",
      limit: 4,
      ctaLabel: "Ver catálogo de software",
    },
    cards: [
      {
        title: "Catálogo de projetos",
        description:
          "Inventário de serviços, software e automações, priorizado para Desenvolvimento.",
        target: "projects",
      },
      {
        title: "Blog",
        description:
          "Cases técnicos e registros de processo, do problema ao aprendizado.",
        target: "blog",
      },
    ],
  }),
  automacao: defineLens("automacao", {
    label: "Automação",
    type: "pipeline",
    seo: {
      title: `Automação — ${USER.logotype}`,
      description:
        "Pipelines e automações que removem trabalho manual, documentados com processo e aprendizado.",
    },
    painel: {
      title: "Pipelines em operação",
      limit: 4,
      ctaLabel: "Ver catálogo de automações",
    },
    cards: [
      {
        title: "Catálogo de projetos",
        description:
          "Inventário de serviços, software e automações, priorizado para Automação.",
        target: "projects",
      },
      {
        title: "Blog",
        description:
          "Cases técnicos e registros de processo, do problema ao aprendizado.",
        target: "blog",
      },
    ],
  }),
};

export function getLens(id?: string): LensConfig {
  return LENSES[id as LensId] ?? LENSES[DEFAULT_LENS];
}

export function getLensFromPath(pathname: string): LensConfig {
  const [segment] = pathname.split("/").filter(Boolean);
  return getLens(segment);
}
