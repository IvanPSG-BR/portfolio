# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

**Site (Astro SSG):** TypeScript, Astro v7, Tailwind CSS v4, Keystatic (CMS
file-based), MDX, Cloudflare Workers com assets estáticos (hospedagem). Deno
como runtime.
**Distribuição para redes (pipeline):** TypeScript/Deno em GitHub Actions,
disparado por push na `main` e por `workflow_dispatch`, publicando via API do
LinkedIn com OAuth 2.0. Sem coleta inbound: o blog é a fonte canônica e a
distribuição é outbound.

## Users

Recrutadores e gestores de TI avaliando um candidato universitário para primeiro
emprego ou estágio em Suporte Técnico e Infraestrutura. Visitam o site como
etapa de triagem — buscam evidência concreta de capacidade prática, autonomia e
comunicação técnica, já que o candidato não possui experiência profissional
formal.

## Product Purpose

Portfólio pessoal que substitui a ausência de histórico profissional por prova
prática: documentação de um servidor pessoal, cases técnicos narrative-driven,
registro de palestras e eventos acadêmicos, e um blog que é a fonte canônica de
conteúdo e distribui seus posts para redes sociais — demonstrando automação e
integração de sistemas.

Sucesso = o recrutador sai do site convencido de que o candidato (a) administra
infraestrutura real, (b) documenta e comunica decisões técnicas com clareza, e
(c) resolve problemas próprios com código.

## Positioning

A narrativa do processo — o _porquê_ e o _como_ das decisões — é o produto.
Enquanto portfólios tradicionais listam tecnologias ou linkam repositórios, este
site expõe o raciocínio de infraestrutura: necessidade, decisão da solução,
implementação, desafios e aprendizado. O pipeline de distribuição do blog para
redes sociais é ele próprio um case documentado no site (post fixado), fechando
o ciclo: o portfólio prova que o candidato constrói o que documenta.

## Operating Context

- Recrutadores acessam o site em desktop ou mobile, durante triagem de
  currículos.
- Não têm acesso direto aos serviços do servidor pessoal (uso pessoal do candidato) —
  dependem da documentação interna de cada case.
- O conteúdo é mantido via Keystatic (local-first, Git-based) ou edição direta
  de MDX; todo post nasce no blog.
- O site é 100% estático e o deploy é disparado por push na `main`. O mesmo push
  pode disparar a distribuição para redes, mas os dois fluxos são independentes.

## Capabilities and Constraints

**Páginas previstas:**

- Home: pitch de 2 linhas + navegação + CTA (currículo e contatos).
- Servidor Pessoal: galeria de cards de serviços → página interna em formato case study
  com seções Necessidade, Implementação, Desafios e Aprendizado.
- Blog: feed cronológico de posts originais do blog, filtros por tag, post
  fixado que documenta o próprio pipeline de distribuição.

**Restrições:**

- MVP sem banco de dados; conteúdo 100% estático no repositório.
- Cloudflare D1 reservado para pós-MVP (painel administrativo).
- Post nasce como rascunho (`draft: true`); publicar é ato intencional.
- Distribuição para rede exige `draft: false` **e** tag de rede no post; sem
  tag, o post fica só no blog.
- Graceful degradation: se a distribuição falhar, o site permanece online e o
  post publicado normalmente — falha de rede social nunca derruba o blog.

**DESIGN VISUAL** [**AQUI**](./DESIGN.md).

## Brand Commitments

- Nome do site: `ivanpsg.me`.
- Candidato: Ivan Pedro Sampaio Gonçalves, graduando em Sistemas da Informação na UNINASSAU.
- Sem identidade visual, logotipo ou guia de marca pré-existentes.

## Evidence on Hand

- Servidor pessoal em operação (servidor real, administrado pelo candidato).
- Presença em redes sociais (LinkedIn) — destino da distribuição dos posts.
- Sem experiência profissional formal, sem cases públicos anteriores, sem
  testimonials.

## Product Principles

1. **Prova acima de promessa.** Todo claim do site é lastreado em documentação
   de processo real, não em listagem de tecnologias ou links para terceiros.
2. **Narrativa como evidência.** O valor está no raciocínio documentado
   (necessidade → decisão → implementação → desafio → aprendizado), não na
   exposição do artefato final.
3. **Autossuficiência técnica.** O candidato constrói, documenta e automatiza o
   próprio portfólio com as mesmas ferramentas que administra no servidor pessoal — o
   meio é a mensagem.
4. **Simplicidade resiliente.** Estático por padrão, automação sob demanda. O
   site nunca quebra porque a distribuição para redes falhou.
5. **Porta de entrada, não currículo.** O site não repete o CV; ele convence o
   recrutador a chamar para a entrevista.

## Accessibility & Inclusion

- Requisitos básicos de acessibilidade web.
- Navegação completa por teclado.
