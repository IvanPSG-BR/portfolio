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

const body = `# ${LOGOTYPE} — Suporte & Infraestrutura

> Portfólio pessoal de ${FULL_NAME}${educationClause}. Documenta um servidor pessoal real, cases técnicos, eventos acadêmicos e agrega conteúdo de redes sociais. O site prova capacidade prática em Suporte Técnico e Infraestrutura por meio da narrativa do processo: contexto, decisão, desafio e aprendizado.

Base URL: https://${domain}/

## Superfícies

- [Home](https://${domain}/): Pitch, serviços em destaque, currículo e contatos
- [Servidor Pessoal](https://${domain}/server): Cases técnicos de infraestrutura real — contexto, processo e desafios
- [Blog](https://${domain}/blog): Feed unificado de posts originais e conteúdo agregado de redes sociais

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
