<!-- SEED: established with the user before implementation; re-run /impeccable document once there's code to capture the actual tokens and components. -->

---
name: ivanpsg.me
description: Portfólio de infraestrutura, desenvolvimento e automação — a narrativa do processo como prova.
colors:
  bg-base: "#0c0a09"
  bg-surface: "#1c1917"
  bg-elevated: "#292524"
  text-primary: "#f5f5f4"
  text-secondary: "#a8a29e"
  text-muted: "#78716c"
  accent: "#2dd4bf"
  accent-strong: "#14b8a6"
  accent-terminal: "#22d3ee"
  cta: "#fbbf24"
  cta-hover: "#f59e0b"
  border: "#44403c"
  border-subtle: "#292524"
typography:
  display:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "3.0625rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "2.4375rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  subtitle:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1.9375rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0em"
  body-lg:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  label:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.05em"
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
  "16": "64px"
  "24": "96px"
components:
  button-primary:
    backgroundColor: "{colors.cta}"
    textColor: "{colors.bg-base}"
    rounded: "{rounded.sm}"
    padding: "12px 24px"
    typography: "label"
  button-primary-hover:
    backgroundColor: "{colors.cta-hover}"
    textColor: "{colors.bg-base}"
    rounded: "{rounded.sm}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
    padding: "12px 24px"
    typography: "label"
  card:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "32px"
  terminal:
    backgroundColor: "{colors.bg-base}"
    textColor: "{colors.accent}"
    rounded: "{rounded.md}"
    padding: "24px"
    typography: "label"
  badge:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.accent}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
    typography: "label"
  lens-switch:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.md}"
    padding: "4px"
    typography: "label"
  lens-switch-active:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.accent}"
    rounded: "{rounded.sm}"
---

# Design System: ivanpsg.me

## Overview

**Creative North Star: "The Operator's Logbook"**

Este é o caderno de bordo de quem opera infraestrutura, constrói software e
automatiza processos de verdade. Não é um portfólio que _exibe_ artefatos — é um
registro de _processo_: o problema que apareceu, a decisão tomada, o que quebrou
no meio do caminho, o que se aprendeu. A estética serve a essa tese: superfícies
escuras como um terminal de madrugada, tipografia limpa como um `README` bem
escrito, cor de destaque reservada para o que está _vivo e funcionando_.

O sistema é deliberadamente austero. Nada de gradiente neon, glassmorphism ou
ilustração genérica de servidor. A decoração seria promessa vazia; o conteúdo é
a prova. A hierarquia visual é carregada pela tipografia e pelo ritmo vertical,
não por enfeite. O visitante — um recrutador ou gestor de TI em triagem, já na
compreensão de uma lente — deve sentir que está lendo a documentação de alguém
que sabe o que faz, não a landing page de uma startup.

O meio é a mensagem: o site foi construído, documentado e automatizado pelo
próprio candidato, com as mesmas ferramentas que ele administra no servidor
pessoal. A sobriedade visual é a tradução honesta disso.

**Key Characteristics:**

- Dark-first, com camadas tonais em vez de sombras.
- Tipografia como interface principal; texto carrega a hierarquia.
- Teal e ciano como vocabulário de terminal funcional; âmbar reservado para
  ação.
- Identidade generalista única; lentes priorizam evidência sem esconder o resto.
- Blocos de código/terminal como cidadãos de primeira classe.
- Mobile-first, leitura longa confortável em ambas as larguras.

## Lentes

A identidade é única e generalista: eyebrow, hero e pitch não mudam entre
Suporte, Dev e Automação. A lente ativa muda apenas o painel da home e os cards
Explore; no catálogo aninhado, ela ordena o inventário com o tipo correspondente
primeiro, sem esconder os demais projetos. A troca de lente é navegação real
entre rotas, com URL sincronizada e View Transitions; o estado nunca vive em
memória ou armazenamento local.

## Colors

Paleta escura e funcional: o chão é pedra quente (stone), o destaque é o teal de
sistema saudável, e a ação é âmbar.

### Primary

- **Teal Signal** (#2dd4bf): O acento principal. Usado em links, estados ativos,
  indicadores de "sistema rodando", ícones funcionais e o cursor do terminal. É
  a cor do `systemctl status` que volta _active (running)_.
- **Teal Deep** (#14b8a6): Estado hover do acento. Não usar como cor de repouso.

### Tertiary

- **Action Amber** (#fbbf24): Cor de CTA e foco de ação. Aparece só onde o
  visitante deve clicar (currículo e contato). Em infra, é o _warning_ que pede
  atenção — não o erro.
- **Action Amber Deep** (#f59e0b): Hover do CTA.

### Neutral

- **Deep Stone** (#0c0a09): Fundo base da página. O chão do terminal.
- **Surface Stone** (#1c1917): Superfície de cards e seções elevadas.
- **Elevated Stone** (#292524): Hover de cards e superfícies sobrepostas.
- **Primary Ink** (#f5f5f4): Texto principal. Alto contraste sobre o fundo
  escuro.
- **Secondary Ink** (#a8a29e): Texto de apoio, metadados, legendas.
- **Muted Ink** (#78716c): Texto terciário, placeholders, rodapés.
- **Hairline** (#44403c): Bordas e divisores.
- **Hairline Subtle** (#292524): Divisores de baixa ênfase.

### Named Rules

**The Uptime Rule.** O teal é reservado para o que está _funcionando_: links,
estados ativos, indicadores de saúde. Nunca decoração de fundo, nunca
preenchimento de área grande.

**The One Action Rule.** O âmbar aparece em no máximo um CTA dominante por
viewport. Sua raridade é o que faz ele puxar o olho.

## Typography

**Display Font:** Geist (com system-ui, sans-serif) **Body Font:** Geist (com
system-ui, sans-serif) **Label/Mono Font:** Geist Mono (com ui-monospace,
monospace) **Logotype Font:** Merriweather (serifada variável, 300–900) —
**exclusiva do wordmark "IvanPSG" no header**. É a única terceira família do
site e existe para dar identidade ao nome; nunca é usada em prosa, títulos,
labels ou UI.

**Character:** Geist carrega clareza e neutralidade — não compete com o
conteúdo, apenas o apresenta. Geist Mono sinaliza "isto é técnico": código,
logs, labels, metadados. A escala é modular (razão 1.25, _major third_) para
criar ritmo vertical previsível. As duas famílias são variáveis e servidas
localmente, o que reduz dependência externa e mantém a tipografia consistente.

### Hierarchy

- **Display** (700, 52px, 1.05): Hero da home de lente. Uma frase, no máximo
  duas linhas. O pitch generalista é o mesmo em todas as lentes.
- **Headline** (700, 49px, 1.1): Título de página e de seção principal.
- **Title** (600, 39px, 1.2): Título de case study, post de blog, card de
  destaque.
- **Subtitle** (600, 31px, 1.3): Subtítulos internos, nome de projeto no card.
- **Body Large** (400, 20px, 1.6): Parágrafo de abertura, lead de case study.
- **Body** (400, 16px, 1.65): Corpo de texto padrão. Largura máxima de 65–75ch
  para leitura longa.
- **Label** (500, 13px, 1.4, 0.05em, monospace): Metadados, tags, datas, labels
  de formulário, saída de terminal.

### Named Rules

**The Mono-Is-Technical Rule.** Geist Mono aparece apenas onde há conteúdo
técnico ou metadado (código, logs, tags, datas). Prosa nunca usa mono.

**The One Voice Rule.** A escala tipográfica faz a hierarquia. Não introduzir
cor, ícone ou caixa para criar destaque que a tipografia já resolve.

## Layout

Modelo de coluna única centrada, com largura máxima de leitura confortável. O
container principal limita-se a ~72ch para prosa e expande para ~1200px em
grades de cards (Catálogo de projetos, Blog). A home de lente mantém o hero e o
painel em duas colunas no desktop e empilha no mobile.

- **Container:** `max-width: 72ch` para leitura; `max-width: 1200px` para
  grades.
- **Gutter:** 24px em mobile, 48px em desktop.
- **Ritmo vertical:** múltiplos de 4px; seções separadas por 96px (desktop) /
  64px (mobile).
- **Grades:** cards em 1 coluna (mobile), 2 colunas (≥768px), 3 colunas
  (≥1024px).
- **Breakpoints:** 640px, 768px, 1024px, 1280px.
- **Densidade:** respirada. Espaço em branco é estrutura, não desperdício —
  reflete a clareza do processo documentado. Padding de card em 32px e gaps de
  32px entre cards; o título nunca encosta na descrição.

## Elevation & Depth

Sistema **flat por padrão**. Profundidade vem de camadas tonais (bg-base →
bg-surface → bg-elevated), não de sombras. Bordas de 1px (`hairline`) separam
superfícies quando o contraste tonal não basta. Sombras só aparecem como
resposta a estado (hover de card), nunca em repouso.

### Shadow Vocabulary

- **Hover Lift** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35)`): Apenas em hover
  de card clicável, para sinalizar interatividade.

### Named Rules

**The Flat-By-Default Rule.** Superfícies são planas em repouso. Profundidade é
tonal, não sombreada. Se precisar de sombra para separar, a camada tonal está
errada.

## Motion

Movimento é funcional e curto. A troca de lente e de catálogo usa View
Transitions (`ClientRouter`) para manter a sensação de continuidade sem recarregar
a página; a URL continua sendo a fonte do estado. Hover de card e foco são
respostas discretas. `prefers-reduced-motion` desativa animações de transição e
scroll suave; nenhum conteúdo depende de movimento para ser lido ou acessado.

## Shapes

Linguagem de forma contida e funcional. Cantos levemente arredondados (4px em
controles, 8px em cards, 12px em containers grandes) — o suficiente para parecer
moderno sem virar "bolha". Badges e pills usam raio total (9999px). Bordas de
1px são a regra para separar superfícies; nunca bordas grossas decorativas.
Blocos de terminal seguem o raio de card (8px), com header de barra de título
opcional.

## Components

### Buttons

- **Shape:** Cantos discretos (4px).
- **Primary:** Fundo âmbar (`{colors.cta}`), texto escuro (`{colors.bg-base}`),
  padding 12px/24px, label em mono maiúsculo. Um por viewport.
- **Hover / Focus:** Hover troca para âmbar profundo (`{colors.cta-hover}`).
  Foco visível com anel de 2px em `{colors.accent}`.
- **Ghost:** Transparente, borda `{colors.border}`, texto
  `{colors.text-primary}`. Para ações secundárias ("ver todos", "voltar").

### Chips / Tags

- **Style:** Fundo `{colors.bg-elevated}`, texto `{colors.accent}`, pill (raio
  total), label mono. Usados para tags de blog e tecnologias de case study.
- **State:** Selecionado (filtro ativo) inverte para fundo `{colors.accent}`,
  texto escuro.

### Cards / Containers

- **Corner Style:** 8px.
- **Background:** `{colors.bg-surface}`, hover `{colors.bg-elevated}`.
- **Shadow Strategy:** Flat em repouso; Hover Lift no hover (ver Elevation).
- **Border:** 1px `{colors.border}`.
- **Internal Padding:** 32px.
- **Composição:** título (Subtitle), metadados (Label mono), descrição curta
  (Body), stack em chips, ações no rodapé. Gap interno de 20px entre título e
  descrição.

### Project Card

- **Uso:** Catálogo de projetos de cada lente. É inventário, não corpo de case.
- **Metadados:** status (Status List) e tipo único (Serviço, Software, Pipeline)
  em pills mono; badge `exemplo` só quando o conteúdo ainda é placeholder.
- **Ações:** `Ler case →` somente com case publicado; `Acessar ↗` somente com
  acesso público; `Repositório ↗` quando houver URL de repositório. Projeto
  privado mostra `status · acesso restrito` em texto; projeto sem acesso não
  mostra ação de acesso. Nunca renderizar botão morto.
- **Estilo:** link de ação em teal (The Uptime Rule); âmbar fica reservado ao CTA
  principal do hero.

### Status List (signature)

- **Style:** Painel de superfície (`{colors.bg-surface}`) com borda
  `{colors.border}`, raio 8px, padding 24px. Cada linha tem nome do projeto em
  Body e status em Label mono com um ponto de 8px: `{colors.accent}`
  (operacional), `{colors.cta-hover}` (experimental) ou `{colors.text-muted}`
  (fora de serviço).
- **Uso:** Painel da home da lente. Mostra os projetos priorizados pela lente,
  sem terminal cosmético, alimentado pela coleção `projects`. A lente muda o
  título, o recorte e o CTA do painel, não o estilo.

### Lens Switch

- **Uso:** Troca entre as home de lente (`/suporte`, `/dev`, `/automacao`) ou
  entre os catálogos (`/[lente]/projetos`). É navegação real com links, não uma
  ilha de estado; teclado e fallback sem JavaScript funcionam.
- **Style:** Container em `{colors.bg-surface}` com borda `{colors.border}` e
  raio 8px; cada lente é uma pill mono com alvo mínimo de 44px. A lente ativa usa
  `{colors.bg-elevated}` e `{colors.accent}`; as demais ficam em
  `{colors.text-secondary}` com hover para `{colors.text-primary}`.
- **Estado:** `aria-current="page"` na lente ativa; a URL sempre reflete a lente.
  A navegação preserva o layout comum e usa View Transitions.

### Navigation

- **Style:** Barra superior fixa ou estática, fundo `{colors.bg-base}` com borda
  inferior `{colors.border}`. Itens em Body, mono para o nome do site. Estado
  ativo em `{colors.accent}`.
- **Links por lente:** `Início` aponta para a home da lente atual, `Projetos`
  para o catálogo da lente atual e `Blog` para `/blog`. O logotipo volta para a
  home da lente atual, com fallback para Suporte fora de uma rota de lente.
- **Mobile:** Menu colapsado em botão hambúrguer; drawer em tela cheia com fundo
  `{colors.bg-base}`. Os scripts de menu, filtro de tags e links externos rodam
  em `astro:page-load` para sobreviver à navegação client-side.

## Do's and Don'ts

### Do:

- **Do** usar camadas tonais (bg-base/surface/elevated) para criar profundidade.
- **Do** reservar o âmbar para um único CTA por viewport.
- **Do** usar Geist Mono para todo conteúdo técnico e metadado.
- **Do** manter prosa em no máximo 72ch de largura.
- **Do** respeitar `prefers-reduced-motion` em qualquer animação.
- **Do** garantir contraste AA (4.5:1) entre texto e fundo.
- **Do** manter eyebrow e hero idênticos entre lentes; só painel e cards Explore
  mudam.
- **Do** priorizar o tipo correspondente à lente no catálogo sem esconder os
  demais projetos.
- **Do** manter a troca de lente como navegação real, com URL sincronizada e
  funcionamento por teclado.

### Don't:

- **Don't** usar sombras em repouso — profundidade é tonal.
- **Don't** usar gradientes chamativos, glassmorphism ou blur decorativo.
- **Don't** usar teal como preenchimento de área grande; ele sinaliza função,
  não decora.
- **Don't** introduzir uma terceira família tipográfica (exceção única:
  Merriweather no wordmark do header).
- **Don't** usar ícones genéricos de servidor stock como substituto de conteúdo
  real.
- **Don't** criar destaque visual que a tipografia já resolve.
- **Don't** criar três heroes ou copy de hero por lente — a identidade é uma só.
- **Don't** renderizar botão de case ou de acesso sem destino válido; projeto
  privado mostra status e restrição, nunca um link que cai em login.
