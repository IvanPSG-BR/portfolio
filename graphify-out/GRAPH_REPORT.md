# Graph Report - portfolio-suporte  (2026-11-28)

## Corpus Check
- Corpus is ~6,437 words - fits in a single context window. You may not need a graph.

## Summary
- 146 nodes · 185 edges · 15 communities (10 shown, 5 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Páginas, Layout e Rotas Astro
- Dependências e Config Astro
- Currículo e Perfil Profissional
- Homelab: Operação de Servidor
- Agregador de Redes Sociais
- Listagem do Blog e Tags
- Tipografia Geist e Licença
- Scripts NPM
- Configuração TypeScript
- Coleções de Conteúdo
- Extensão e Inclusão Digital
- Regra de Cor: Action Amber
- Regra de Cor: Teal Signal
- Componente Terminal
- Skills e Decisões (AGENTS)

## God Nodes (most connected - your core abstractions)
1. `Portfólio suporte.ivanpsg` - 6 edges
2. `Ivan Pedro Sampaio Gonçalves (currículo)` - 6 edges
3. `Agregador de redes sociais` - 6 edges
4. `scripts` - 5 edges
5. `Homelab (servidor real administrado pelo candidato)` - 5 edges
6. `Site Astro SSG (TypeScript, Astro v7, Tailwind v4, MDX)` - 5 edges
7. `astro` - 4 edges
8. `The Operator's Logbook` - 4 edges
9. `Servidor Homelab (celular antigo com ADB/root/Termux)` - 4 edges
10. `Automação só é útil quando falha de forma segura` - 4 edges

## Surprising Connections (you probably didn't know these)
- `Servidor Homelab (celular antigo com ADB/root/Termux)` --semantically_similar_to--> `Homelab (servidor real administrado pelo candidato)`  [INFERRED] [semantically similar]
  public/curriculo.pdf → PRODUCT.md
- `Seminário APIEXT1 (Redes Sociais no Desenvolvimento Profissional)` --semantically_similar_to--> `Narrativa como evidência`  [INFERRED] [semantically similar]
  public/curriculo.pdf → PRODUCT.md
- `Bacharelado em Sistemas de Informação – UNINASSAU` --conceptually_related_to--> `Portfólio suporte.ivanpsg`  [INFERRED]
  public/curriculo.pdf → PRODUCT.md
- `Ivan Pedro Sampaio Gonçalves (currículo)` --references--> `Portfólio suporte.ivanpsg`  [INFERRED]
  public/curriculo.pdf → PRODUCT.md
- `Geist (tipografia display/body)` --references--> `Geist Font Software (Vercel/basement.studio)`  [INFERRED]
  DESIGN.md → public/fonts/OFL.txt

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Regras nomeadas do design system (Uptime, One Action, Mono-Is-Technical, One Voice, Flat-By-Default)** — design_uptime_rule, design_one_action_rule, design_mono_is_technical_rule, design_one_voice_rule, design_flat_by_default_rule [EXTRACTED 1.00]
- **Cadeia de evidência do Homelab (produto, design e currículo)** — product_homelab, design_status_list, public_curriculo_servidor_homelab, public_curriculo_tailscale, public_curriculo_termux [INFERRED 0.85]
- **Princípios de produto (prova, narrativa, autossuficiência, resiliência)** — product_prova_acima_de_promessa, product_narrativa_como_evidencia, product_autossuficiencia_tecnica, product_simplicidade_resiliente [EXTRACTED 1.00]
- **Estudos de caso do homelab** — src_content_homelab_agregador_social, src_content_homelab_monitoramento, src_content_homelab_servidor_de_midia [INFERRED 0.85]
- **Pipeline do agregador social: coleta, normalização, rascunho e rebuild** — src_content_homelab_agregador_social_coleta_cron, src_content_homelab_agregador_social_normalizacao_zod, src_content_homelab_agregador_social_rebuild_webhook, src_content_blog_agregador_por_que_microsservico [INFERRED 0.85]

## Communities (15 total, 5 thin omitted)

### Community 0 - "Páginas, Layout e Rotas Astro"
Cohesion: 0.10
Nodes (14): contacts, email, instagram, linkedin, year, links, Props, sourceLabel (+6 more)

### Community 1 - "Dependências e Config Astro"
Cohesion: 0.11
Nodes (25): dependencies, astro@^7.4.13, @astrojs/markdown-satteri@^0.4.10, @astrojs/mdx@^8.1.6, @astrojs/sitemap@^3.7.6, @keystatic/astro@^6.0.0, @keystatic/core@^0.6.10, tailwindcss@^4.3.5 (+17 more)

### Community 2 - "Currículo e Perfil Profissional"
Cohesion: 0.10
Nodes (18): Astro dev em background mode, Status List (componente assinatura), Terminal Block, Camadas Tonais (bg-base, bg-surface, bg-elevated), Agregador de conteúdo multi-plataforma, Site Astro SSG (TypeScript, Astro v7, Tailwind v4, MDX), Cloudflare Pages (hospedagem estática), Homelab (servidor real administrado pelo candidato) (+10 more)

### Community 3 - "Homelab: Operação de Servidor"
Cohesion: 0.16
Nodes (12): Bastidores do servidor, Montagem do servidor e organização do rack, Primeiros passos no homelab, Início do homelab: hardware, sistema e primeiros serviços, Segurança em redes domésticas, Acesso remoto com ponto único de controle, Segmentação de rede doméstica por confiança, Monitoramento e alertas (+4 more)

### Community 4 - "Agregador de Redes Sociais"
Cohesion: 0.43
Nodes (6): Por que construí meu próprio agregador, Microsserviço que coleta, normaliza e grava rascunhos no repositório, Agregador de redes sociais, Coleta periódica via cron, Normalização com Zod para schema único, Rebuild automático na Cloudflare Pages via webhook

### Community 5 - "Listagem do Blog e Tags"
Cohesion: 0.25
Nodes (5): buttons, cards, posts, sourceLabel, tags

### Community 6 - "Tipografia Geist e Licença"
Cohesion: 0.33
Nodes (4): Geist (tipografia display/body), Geist Mono (label/mono), Geist Font Software (Vercel/basement.studio), SIL Open Font License 1.1

### Community 7 - "Scripts NPM"
Cohesion: 0.40
Nodes (5): scripts, astro, build, dev, preview

### Community 8 - "Configuração TypeScript"
Cohesion: 0.40
Nodes (4): astro/tsconfigs/strict, exclude, extends, include

### Community 9 - "Coleções de Conteúdo"
Cohesion: 0.40
Nodes (4): blog, collections, eventos, homelab

## Knowledge Gaps
- **17 isolated node(s):** `astro/tsconfigs/strict`, `Teal Signal`, `Action Amber`, `Status List (componente assinatura)`, `Terminal Block` (+12 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 73 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `astro` connect `Dependências e Config Astro` to `Coleções de Conteúdo`?**
  _High betweenness centrality (0.143) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Portfólio suporte.ivanpsg` (e.g. with `Ivan Pedro Sampaio Gonçalves (currículo)` and `Bacharelado em Sistemas de Informação – UNINASSAU`) actually correct?**
  _`Portfólio suporte.ivanpsg` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `astro/tsconfigs/strict`, `Teal Signal`, `Action Amber` to the rest of the system?**
  _17 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Páginas, Layout e Rotas Astro` be split into smaller, more focused modules?**
  _Cohesion score 0.09848484848484848 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `Scripts NPM` to `Dependências e Config Astro`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `Agregador de redes sociais` (e.g. with `Agregador como produtor de conteúdo, não dependência de runtime` and `Automação só é útil quando falha de forma segura`) actually correct?**
  _`Agregador de redes sociais` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `Dependências e Config Astro` be split into smaller, more focused modules?**
  _Cohesion score 0.10582010582010581 - nodes in this community are weakly interconnected._