# Portfólio IvanPSG

Portfólio pessoal de Ivan Pedro Sampaio Gonçalves, graduando em Sistemas da Informação na UNINASSAU, voltado a recrutadores e gestores de TI. O site substitui a ausência de experiência profissional formal por prova prática: documentação de um homelab real, cases técnicos, eventos e um blog.

O blog é a **fonte canônica** de conteúdo e **distribui posts para redes sociais** (LinkedIn no MVP) quando o post está publicado e etiquetado para uma rede. Este README cobre visão rápida, comandos e o visual do sistema. A arquitetura técnica completa, escrita para consumo por agentes de IA, está em [ARCHITECTURE.md](./ARCHITECTURE.md).

**Documentação relacionada:** [Produto](./PRODUCT.md) · [Design](./DESIGN.md) · [Arquitetura](./ARCHITECTURE.md)

## Quick Start

1. Clone o repositório.
2. Instale dependências: `deno install`.
3. Configure ambiente: `cp .env.example .env`.
4. Suba o servidor: `deno run dev:bg`.

## Comandos

| Comando                 | Descrição                                   |
| ----------------------- | ------------------------------------------- |
| `deno run dev`          | Servidor de desenvolvimento (foreground)    |
| `deno run dev:bg`       | Servidor em background (para agentes)       |
| `deno run dev:bg:stop`  | Para o servidor em background               |
| `deno run dev:bg:status`| Status do servidor em background            |
| `deno run dev:bg:logs`  | Logs do servidor em background              |
| `deno run build`        | Build de produção (SSG)                     |
| `deno run preview`      | Preview do build                            |

## Arquitetura

### Fluxo de publicação

```
  Autor escreve          Keystatic salva        git push / PR merge
  no Keystatic       ->  MDX no repositório ->  na branch main
  (local-first)          (draft ou final)       (gatilho duplo)
                                                      |
                          +---------------------------+---------------------------+
                          |                                                       |
                          v                                                       v
                Cloudflare Pages                                   GitHub Actions: distribute.yml
                (deploy nativo)                                    +--------------------------+
                          |                                        | 1. Diff do push          |
                          v                                        |    -> posts novos        |
                  Rebuild SSG                                      | 2. Le frontmatter        |
                  Site online com                                  | 3. Gate: draft:false     |
                  o post publicado                                 |    AND tag de rede       |
                                                                   | 4. Converte MDX -> texto |
                                                                   | 5. Publica via API       |
                                                                   +-------------+------------+
                                                                                 |
                                          +--------------------------------------+-------------------------------------+
                                          v                                                                        v
                               +------------------------+                                          +---------------------------------+
                               | Sucesso                |                                          | Falha                           |
                               | * Post criado na rede  |                                          | * Retry 3x (backoff)            |
                               | * ID + URL no summary  |                                          | * Log estruturado JSON          |
                               | * Registro (§3.4)      |                                          | * Notificacao por e-mail        |
                               +------------------------+                                          | * Re-execucao manual (dispatch) |
                                                                                                     +---------------------------------+
```

O site e o pipeline são **independentes**: o deploy do blog nunca espera a distribuição. Falha de rede social não derruba o site.

### Componentes

| Camada      | Tecnologia              | Papel                                          |
| ----------- | ----------------------- | ---------------------------------------------- |
| Runtime     | Deno                    | Tooling, scripts, `astro check`                |
| Framework   | Astro (SSG)             | HTML estático gerado a partir de MDX           |
| Conteúdo    | MDX + Keystatic         | Posts versionados no Git; CMS local-first      |
| Estilo      | Tailwind CSS            | Utility-first, tree-shaken                     |
| Hospedagem  | Cloudflare Pages        | CDN global; rebuild a cada push `main`         |
| Distribuição| GitHub Actions (Deno)   | Publica posts etiquetados nas redes            |
| Rede (MVP)  | LinkedIn REST API       | Post de texto via `POST /rest/posts`           |

### Gate de disparo

Um post só é distribuído sob **duas** condições simultâneas:

| Situação                           | Resultado                                            |
| ---------------------------------- | ---------------------------------------------------- |
| Rascunho com tag `linkedin`        | Não distribui (anti-vazamento)                        |
| Publicado sem tag de rede          | Não distribui (fica só no blog)                       |
| Publicado com tag `linkedin`       | Distribui para o LinkedIn                             |
| Publicado com `linkedin` + `devto` | Distribui para ambas, quando os adaptadores existirem |
| Tag de rede sem adaptador          | Ignora a rede; registra aviso no log                  |

### Conversão do post (MDX → LinkedIn)

| Entrada (frontmatter/corpo) | Saída (post LinkedIn)                       |
| --------------------------- | ------------------------------------------- |
| `title`                     | Primeira linha do post                      |
| —                           | Linha em branco após o título               |
| Corpo MDX                   | Texto, parágrafos e ordem preservados       |
| Links no corpo              | URL crua mantida no ponto onde aparecia     |
| `tags` temáticas            | Hashtags ao final, separadas por espaço     |
| Tag de distribuição         | Excluída — nunca vira hashtag               |

### Sequência (caso feliz)

```
Autor    GitHub    Actions    LinkedIn API    Pages
  |        |         |            |             |
  |-- edita no Keystatic (draft:false, tags + "linkedin")
  |-- push main -->|  |            |             |
  |        |--deploy hook---------->|             |--> rebuild SSG
  |        |--workflow run-->|      |             |    (site online c/ post)
  |        |         |--diff do push (posts afetados)
  |        |         |--gate: draft + tag  ok
  |        |         |--render MDX -> achatar HTML
  |        |         |--POST api.linkedin.com/rest/posts
  |        |         |     (Linkedin-Version, X-Restli 2.0.0) -->|
  |        |         |<------- 201 + header x-restli-id ---------
  |        |         |--grava .distribution.json
  |<-- e-mail: publicado + url ---------|
```

## Secrets e segurança

| Secret                | Uso                                              |
| --------------------- | ------------------------------------------------ |
| `LINKEDIN_ACCESS_TOKEN` | Token de 60 dias; renovado via fluxo 3-legged  |
| `LINKEDIN_CLIENT_ID`  | OAuth app do LinkedIn Developer Portal           |
| `LINKEDIN_CLIENT_SECRET` | Troca de authorization code por token         |
| `LINKEDIN_REFRESH_TOKEN` | Opcional; só com app aprovado no MDP          |
| `SMTP_*`              | Credenciais para notificação de falha/sucesso    |

Regras: secrets só nos GitHub Secrets, nunca no repositório nem no homelab;
`publish` só roda na `main` (nunca em PR aberto); escopo OAuth mínimo para
publicar: `w_member_social` (o `sub` de `/v2/userinfo` exige `openid`; o
`r_liteprofile` está obsoleto).

## Inbound → Outbound

O modelo de "agregador" original (redes sociais → blog) foi substituído pelo
modelo de distribuição (blog → redes sociais). Comparação:

| Dimensão            | Antes (`INITIAL_CONTEXT.md`)        | Agora                                |
| ------------------- | ----------------------------------- | ------------------------------------ |
| Direção do fluxo    | Redes → blog (agregar)              | Blog → redes (distribuir)            |
| Fonte canônica      | Incerta (conteúdo nascia fora)      | Blog (única origem)                  |
| Executor            | Homelab (cron + webhook)            | GitHub Actions (push `main`)         |
| Relação com a rede  | Destino: recebia conteúdo           | Origem: envia conteúdo (LinkedIn MVP)|
| Papel das tags      | Origem (`#linkedin` = veio de lá)   | Rota + tema (`#linkedin` = vai p/ lá)|
| Rascunho            | Autogerado, exige aprovação         | Autor escreve e troca `draft`        |
| Limite operacional  | Servidor 24/7, APIs fechadas        | Runner efêmero, OAuth auditável      |

Detalhes, decisões e roadmap: [ARCHITECTURE.md](./ARCHITECTURE.md).

