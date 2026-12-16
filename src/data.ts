export interface Contacts {
  email: string;
  linkedin: string;
  whatsapp: number;
}

export interface Education {
  level: string;
  degree: string;
  academy: string;
  inProgress: boolean;
}

const education: Education[] = [
  {
    level: "Bacharelado",
    degree: "Sistemas de Informação",
    academy: "UNINASSAU",
    inProgress: true,
  },
  {
    level: "Técnico",
    degree: "Informática",
    academy: "CEEP CPI Newton Sucupira",
    inProgress: false,
  },
];

const currentEducation = education.find((item) => item.inProgress) ?? education[0];

export interface User {
  fullName: string;
  logotype: string;
  region: string;
  currentCompany: string;
  githubUrl: string;
  contacts: Contacts;
  education: Education[];
  currentEducation: Education | undefined;
  educationStatus: string;
}

export const USER: User = {
  fullName: "Ivan Pedro Sampaio Gonçalves",
  logotype: "IvanPSG",
  region: "Salvador/BA",
  currentCompany: "",
  githubUrl: "https://github.com/IvanPSG-BR",
  contacts: {
    email: "ivanpedrosampaio@gmail.com",
    linkedin: "https://www.linkedin.com/in/ivanpsg-ti",
    whatsapp: 5571983937297,
  },
  education,
  currentEducation,
  educationStatus: currentEducation?.inProgress ? "Graduando" : "Formado",
};

export interface Breadcrumb {
  name: string;
  url: string;
}

const routes: Website["routes"] = {
  home: "/[lente]",
  projects: "/[lente]/projetos",
  blog: "/blog",
};

const breadcrumbs: Website["breadcrumbs"] = {
  home: { name: "Início", url: routes.home },
  blog: { name: "Blog", url: routes.blog },
  projects: { name: "Projetos", url: routes.projects },
};

const locale = "pt-BR";

export interface Website {
  domains: string[];
  locale: string;
  ogLocale: string;
  resumePath: string;
  routes: {
    home: string;
    projects: string;
    blog: string;
  };
  breadcrumbs: Record<"home" | "blog" | "projects", Breadcrumb>;
}

export const WEBSITE: Website = {
  domains: ["ivanpsg.me"],
  locale: locale,
  ogLocale: locale.replace("-", "_"),
  resumePath: "/curriculo.pdf",
  routes: routes,
  breadcrumbs: breadcrumbs,
};
