import type { APIRoute } from "astro";
import { USER, WEBSITE } from "../data.ts";

const domain = WEBSITE.domains[0];
const education = USER.currentEducation
  ? `${USER.educationStatus.toLowerCase()} em ${USER.currentEducation.degree} na ${USER.currentEducation.academy}`
  : "";
const educationClause = education ? `, ${education}` : "";

const body = `# ${USER.logotype} — Infraestrutura, Desenvolvimento & Automação

> Portfólio pessoal de ${USER.fullName}${educationClause}. Documenta projetos reais em três lentes — Suporte, Dev e Automação — com cases técnicos, eventos acadêmicos e agregação de conteúdo de redes sociais. O site prova capacidade prática por meio da narrativa do processo: contexto, decisão, desafio e aprendizado.

Base URL: https://${domain}/

## Superfícies

- [Suporte](https://${domain}/suporte): Home da lente de infraestrutura e suporte técnico
- [Catálogo de Suporte](https://${domain}/suporte/projetos): Inventário de projetos priorizado para Suporte
- [Dev](https://${domain}/dev): Home da lente de desenvolvimento de software
- [Catálogo de Dev](https://${domain}/dev/projetos): Inventário de projetos priorizado para Dev
- [Automação](https://${domain}/automacao): Home da lente de pipelines e automações
- [Catálogo de Automação](https://${domain}/automacao/projetos): Inventário de projetos priorizado para Automação
- [Blog](https://${domain}/blog): Cases técnicos, posts originais e conteúdo agregado de redes sociais

## Documentação do Projeto

- [PRODUCT.md](${USER.githubUrl}/portfolio/blob/main/PRODUCT.md): Propósito, posicionamento e princípios do produto
- [DESIGN.md](${USER.githubUrl}/portfolio/blob/main/DESIGN.md): Sistema de design visual
- [README.md](${USER.githubUrl}/portfolio/blob/main/README.md): Visão geral do repositório

## Currículo

- [Currículo (PDF)](https://${domain}${WEBSITE.resumePath}): Currículo completo em PDF

## Código-fonte

- [Repositório no GitHub](${USER.githubUrl}/portfolio): Código do site (Astro, Tailwind CSS, Keystatic)
`;

export const GET: APIRoute = () =>
  new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
