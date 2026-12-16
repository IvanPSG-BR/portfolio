import type { APIRoute } from "astro";
import { DOMAINS, EDUCATION, FULL_NAME, LOGOTYPE } from "../data.ts";

const domain = DOMAINS[0];
const currentEducation = EDUCATION.find((item) => item.inProgress) ??
  EDUCATION[0];
const educationStatus = currentEducation?.inProgress ? "graduando" : "graduado";
const education = currentEducation
  ? `${educationStatus} em ${currentEducation.degree} na ${currentEducation.academy}`
  : "";
const educationClause = education ? `, ${education}` : "";

const body = `# ${LOGOTYPE} — Infraestrutura, Desenvolvimento & Automação

> Portfólio pessoal de ${FULL_NAME}${educationClause}. Documenta projetos reais em três lentes — Suporte, Dev e Automação — com cases técnicos, eventos acadêmicos e agregação de conteúdo de redes sociais. O site prova capacidade prática por meio da narrativa do processo: contexto, decisão, desafio e aprendizado.

Base URL: https://${domain}/

## Superfícies

- [Suporte](https://${domain}/suporte): Home da lente de infraestrutura e suporte técnico
- [Catálogo de Suporte](https://${domain}/suporte/projects): Inventário de projetos priorizado para Suporte
- [Dev](https://${domain}/dev): Home da lente de desenvolvimento de software
- [Catálogo de Dev](https://${domain}/dev/projects): Inventário de projetos priorizado para Dev
- [Automação](https://${domain}/automacao): Home da lente de pipelines e automações
- [Catálogo de Automação](https://${domain}/automacao/projects): Inventário de projetos priorizado para Automação
- [Blog](https://${domain}/blog): Cases técnicos, posts originais e conteúdo agregado de redes sociais

## Documentação do Projeto

- [PRODUCT.md](https://github.com/IvanPSG-BR/portfolio/blob/main/PRODUCT.md): Propósito, posicionamento e princípios do produto
- [DESIGN.md](https://github.com/IvanPSG-BR/portfolio/blob/main/DESIGN.md): Sistema de design visual
- [README.md](https://github.com/IvanPSG-BR/portfolio/blob/main/README.md): Visão geral do repositório

## Currículo

- [Currículo (PDF)](https://${domain}/curriculo.pdf): Currículo completo em PDF

## Código-fonte

- [Repositório no GitHub](https://github.com/IvanPSG-BR/portfolio): Código do site (Astro, Tailwind CSS, Keystatic)
`;

export const GET: APIRoute = () =>
  new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
