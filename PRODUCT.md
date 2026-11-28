# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

**Site (Astro SSG):** TypeScript, Astro v7, Tailwind CSS v4, Keystatic (CMS file-based), MDX, Cloudflare Pages (hospedagem). Deno como runtime alvo.
**Agregador (microsserviço):** TypeScript, cron, fetch/RSS + FastCRW (scraping), JSON estruturado (Zod), homelab próprio.

## Users

Recrutadores e gestores de TI avaliando um candidato universitário para primeiro emprego ou estágio em Suporte Técnico e Infraestrutura. Visitam o site como etapa de triagem — buscam evidência concreta de capacidade prática, autonomia e comunicação técnica, já que o candidato não possui experiência profissional formal.

## Product Purpose

Portfólio pessoal que substitui a ausência de histórico profissional por prova prática: documentação de um homelab real, cases técnicos narrative-driven, registro de palestras e eventos acadêmicos, e um blog com agregador de conteúdo multi-plataforma que demonstra automação e integração de sistemas.

Sucesso = o recrutador sai do site convencido de que o candidato (a) administra infraestrutura real, (b) documenta e comunica decisões técnicas com clareza, e (c) resolve problemas próprios com código.

## Positioning

A narrativa do processo — o *porquê* e o *como* das decisões — é o produto. Enquanto portfólios tradicionais listam tecnologias ou linkam repositórios, este site expõe o raciocínio de infraestrutura: contexto do problema, passos lógicos da solução, desafios encontrados e como foram contornados. O agregador de redes sociais é ele próprio um case documentado no site (post fixado), fechando o ciclo: o portfólio prova que o candidato constrói o que documenta.

## Operating Context

- Recrutadores acessam o site em desktop ou mobile, durante triagem de currículos.
- Não têm acesso direto aos serviços do homelab (uso pessoal do candidato) — dependem da documentação interna de cada case.
- O conteúdo é mantido via Keystatic (local-first, Git-based) ou via o agregador automático (que gera rascunhos no repositório).
- O site é 100% estático; novos conteúdos entram via rebuild disparado por webhook da Cloudflare Pages quando o agregador detecta novo post externo.

## Capabilities and Constraints

**Páginas previstas:**
- Home: pitch de 2 linhas + navegação + CTA (currículo e contatos).
- Homelab: galeria de cards de serviços → página interna em formato case study (GIF/imagem, contexto, processo, desafios).
- Eventos & Palestras: lista de seminários/projetos de extensão → página interna (resumo, papel do candidato, slides, takeaways).
- Blog & Agregador: feed cronológico unificado (posts originais + agregados de redes sociais), filtros por tag, post fixado sobre o próprio agregador.

**Restrições:**
- MVP sem banco de dados; conteúdo 100% estático no repositório.
- Cloudflare D1 reservado para pós-MVP (painel administrativo).
- Todo conteúdo agregado externamente entra como rascunho — requer aprovação manual para publicação.
- Graceful degradation: se o agregador falhar, o site permanece online com conteúdo estático existente.

**Pendente: DESIGN VISUAL E UI/UX.** Paleta de cores, tipografia, componentes e estética geral. Apenas arquitetura de informação e layout superficial definidos.

**Pendente: PLANO DE IMPLEMENTAÇÃO.** Passo a passo de desenvolvimento, schemas JSON (estado do observador e conteúdo agregado), scripts de automação e estrutura de pastas.

## Brand Commitments

- Nome do site: `suporte.ivanpsg.[EXTENSÃO]` (domínio TLD a decidir).
- Candidato: Ivan PSG, graduando em Sistemas da Informação na UNINASSAU (2º semestre).
- Sem identidade visual, logotipo ou guia de marca pré-existentes.

## Evidence on Hand

- Homelab pessoal em operação (servidor real, administrado pelo candidato).
- Participação em seminários acadêmicos e projetos de extensão.
- Presença em redes sociais (LinkedIn, Instagram) — conteúdo existente para o agregador.
- Sem experiência profissional formal, sem cases públicos anteriores, sem testimonials.

## Product Principles

1. **Prova acima de promessa.** Todo claim do site é lastreado em documentação de processo real, não em listagem de tecnologias ou links para terceiros.
2. **Narrativa como evidência.** O valor está no raciocínio documentado (contexto → decisão → desafio → aprendizado), não na exposição do artefato final.
3. **Autossuficiência técnica.** O candidato constrói, documenta e automatiza o próprio portfólio com as mesmas ferramentas que administra no homelab — o meio é a mensagem.
4. **Simplicidade resiliente.** Estático por padrão, dinâmico sob demanda. O site nunca quebra porque o agregador quebrou.
5. **Porta de entrada, não currículo.** O site não repete o CV; ele convence o recrutador a chamar para a entrevista.

## Accessibility & Inclusion

- Requisitos básicos de acessibilidade web.
- Navegação completa por teclado.
