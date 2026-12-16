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
emprego ou estágio em TI, em qualquer subárea — Suporte Técnico, Desenvolvimento
ou Automação. Suporte Técnico é a porta de entrada mais acessível e a lente
padrão. Chegam por link direcionado (LinkedIn, GitHub, currículo ou candidatura)
já na lente certa, em desktop ou mobile, durante a triagem. Buscam evidência
concreta de capacidade prática, autonomia e comunicação técnica, já que o
candidato não possui experiência profissional formal.

## Product Purpose

Portfólio pessoal generalista que substitui a ausência de histórico profissional
por prova prática em três corpos de evidência: Suporte, Desenvolvimento e
Automação. O catálogo de projetos é um inventário operacional do que existe e
roda; os cases narrative-driven vivem no blog, que é a fonte canônica de
conteúdo e distribui seus posts para redes sociais. O site também registra
palestras e eventos acadêmicos, demonstrando automação e integração de sistemas.

Sucesso = o recrutador sai do site convencido de que o candidato (a) administra
infraestrutura real, (b) documenta e comunica decisões técnicas com clareza, e
(c) resolve problemas próprios com código.

## Positioning

A narrativa do processo — o _porquê_ e o _como_ das decisões — é o produto.
Enquanto portfólios tradicionais listam tecnologias ou linkam repositórios, este
site expõe o raciocínio por trás das decisões: necessidade, solução,
implementação, desafios e aprendizado. O site mantém uma identidade generalista
única: um pitch de estagiário com prática em infraestrutura, desenvolvimento e
automação, e três lentes de evidência que priorizam o conteúdo sem esconder o
restante. Cada candidatura recebe uma URL já na lente certa; a lente é camada de
apresentação sobre home e catálogo, não modo global do site. O catálogo é
inventário do que existe e opera; os cases documentam o processo no blog. O
pipeline de distribuição do blog para redes sociais é ele próprio um case
documentado no site (post fixado), fechando o ciclo: o portfólio prova que o
candidato constrói o que documenta.

## Operating Context

- Recrutadores chegam por link direcionado (LinkedIn, GitHub, currículo ou
  candidatura) já na lente certa, em desktop ou mobile, durante a triagem. A home
  não é necessariamente o ponto de entrada.
- O site é lido por humanos; ATS faz parsing do currículo, não do portfólio.
- Serviços públicos são apenas apps seguros e isolados, mantidos no ar. Serviços
  privados ficam atrás de Zero Trust e não são funil de recrutador; a evidência
  vem do catálogo e dos cases.
- Posts são mantidos via Keystatic (local-first, Git-based) ou edição direta de
  MDX; projetos do catálogo são arquivos JSON versionados. Todo post nasce no
  blog, e cases são posts com tag temática.
- O site é 100% estático e o deploy é disparado por push na `main`. O mesmo push
  pode disparar a distribuição para redes, mas os dois fluxos são independentes.

## Capabilities and Constraints

**Páginas previstas:**

- Rotas de lente: `/suporte`, `/dev` e `/automacao`, com catálogo aninhado
  `/[lente]/projetos`; todas geradas estaticamente, com título, meta e OG
  próprios. `/` e `/projetos` apontam para a lente padrão (Suporte), e `/projects`
  e `/server` redirecionam para `/projetos`. Não existe catálogo neutro: toda
  visualização do catálogo é contextual à lente.
- Home de lente: eyebrow e hero fixos e generalistas, com CTA para currículo e
  contatos; o switch troca o painel e os cards Explore, navegando entre as rotas
  com URL sincronizada e transição de página.
- Catálogo de projetos: inventário contextual à lente, com cards leves (nome,
  descrição breve, case opcional e acesso condicional). A ordenação coloca
  primeiro o tipo correspondente à lente — Serviço em Suporte, Software em Dev,
  Pipeline em Automação — sem esconder os demais; o desempate é destaque, status
  (operacional antes de experimental) e nome/data.
- Blog: feed cronológico com filtros e busca por tags; cases são posts com tag
  temática; a lente não altera a ordem do blog; post fixado documenta o pipeline.

**Conteúdo e acesso:**

- Cada projeto tem um tipo único e obrigatório — Serviço, Software ou Pipeline —
  e o título codifica autoria: implantação de app operado, desenvolvimento de
  sistema autoral ou automação de processo construído.
- Cards do catálogo não exibem botão de case quando o case ainda não existe, e o
  acesso é condicional: público, privado ou nenhum.
- Acesso público apenas para apps seguros e isolados, sem dados sensíveis nem
  credenciais de outros serviços. Serviços privados exibem "operacional · acesso
  restrito", nunca um botão "Acessar" que cai em login.
- Cada lente precisa de conteúdo mínimo real antes do merge em produção; sem
  placeholders. Exemplos de limiar: dois posts e um case finalizado, ou um post
  e dois cases em andamento.

**Restrições:**

- MVP sem banco de dados; conteúdo 100% estático no repositório.
- Cloudflare D1 reservado para pós-MVP (painel administrativo).
- Post nasce como rascunho (`draft: true`); publicar é ato intencional.
- Distribuição para rede exige `draft: false` **e** tag de rede no post; sem
  tag, o post fica só no blog.
- Posts acima do limite da rede não são truncados; o caminho long-form no
  LinkedIn é pós-MVP e depende de aprovação externa ou publicação manual.
- Graceful degradation: se a distribuição falhar, o site permanece online e o
  post publicado normalmente — falha de rede social nunca derruba o blog.

**DESIGN VISUAL** [**AQUI**](./DESIGN.md).

## Brand Commitments

- Nome do site: `ivanpsg.me`.
- Candidato: Ivan Pedro Sampaio Gonçalves, graduando em Sistemas da Informação na UNINASSAU.
- Identidade generalista única: um pitch de estagiário com prática em
  infraestrutura, desenvolvimento e automação; sem três personas.
- Sem identidade visual, logotipo ou guia de marca pré-existentes.

## Evidence on Hand

- Servidor pessoal em operação (servidor real, administrado pelo candidato).
- Âncoras por lente: Suporte — cases e serviços do servidor; Dev — o próprio site
  (Astro, Keystatic, CI/CD); Automação — pipeline de distribuição e runs
  públicos.
- Presença em redes sociais (LinkedIn) — destino da distribuição dos posts.
- Sem experiência profissional formal, sem cases públicos anteriores ao
  portfólio, sem testimonials.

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
5. **Porta de entrada, não currículo.** O site recebe o candidato já na lente
   certa e o convence a chamar para a entrevista; não repete o CV.
6. **Generalismo com contexto.** Uma identidade e um pitch; as lentes priorizam
   evidência sem esconder as demais. O estado da lente vive na URL e é
   compartilhável.

## Accessibility & Inclusion

- Requisitos básicos de acessibilidade web.
- Navegação completa por teclado, com foco visível.
- Troca de lente como links reais, funcional sem JavaScript; transições
  respeitam `prefers-reduced-motion`.
- Leitura confortável em mobile e desktop.
