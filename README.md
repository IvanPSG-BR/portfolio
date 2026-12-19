# Portfólio IvanPSG

[DESENVOLVIMENTO TEMPORARIAMENTE PAUSADO POR MOTIVOS DE: **Fim de Ano**. RETORNO PLANEJADO: **04/01/2027**]

Portfólio pessoal de Ivan Pedro Sampaio Gonçalves, graduando em Sistemas da Informação na UNINASSAU, voltado a recrutadores e gestores de TI. O site substitui a ausência de experiência profissional formal por prova prática: documentação de um servidor pessoal, cases técnicos, eventos e um blog.

O blog é a **fonte canônica** de conteúdo e **distribui posts para redes sociais** (hoje, LinkedIn) quando o post está publicado e etiquetado para uma rede. Este README cobre visão rápida, comandos e o visual do sistema. A arquitetura técnica completa, escrita para consumo por agentes de IA, está em [ARCHITECTURE.md](./ARCHITECTURE.md).

Documentos Referência (para humanos): [`.docs/`](.docs)
Documentos Referência (para LLMs): [`.agents/`](.agents)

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

```mermaid
flowchart TD
    A([✍️ Autor escreve no Keystatic]) --> B[📝 MDX no repositório]
    B --> C[🚀 Push/merge na main ou dispatch]
    C --> D[🌐 Deploy do site]
    D -->|sucesso| E[⚙️ Workflow delivery.yml]
    C -.->|dispatch manual| E

    D --> F[🖥️ Site online com o post]

    E --> G[🔎 Varredura de src/content/blog/*.mdx]
    G --> H{✅ Gate de disparo?<br/>draft: false explícito<br/>placeholder: false/ausente<br/>tag de rede}
    H -->|Não| I[⏭️ Ignora post]
    H -->|Sim| J{📒 Já está no índice?}
    J -->|Sim| K[⏭️ Pula duplicata]
    J -->|Não| L[🏗️ Build Astro + achatar HTML]
    L --> M[🔗 POST /rest/posts]
    M --> N{Resultado}
    N -->|201 Created| O[✅ Registra ID + URL no índice]
    O --> P[📊 Step summary]
    N -->|Falha retryável| Q[🔁 1 + 3 retries<br/>10s / 60s / 300s]
    Q --> M
    N -->|Falha terminal| R[❌ Run falha + step summary]
    Q -->|retries esgotados| R
    R --> S[📧 Notificação por e-mail<br/>pós-MVP]

    classDef startEnd fill:#E6E6FA,stroke:#333,stroke-width:2px,color:darkblue
    classDef process fill:#90EE90,stroke:#333,stroke-width:2px,color:darkgreen
    classDef decision fill:#FFD700,stroke:#333,stroke-width:2px,color:black
    classDef error fill:#FFB6C1,stroke:#DC143C,stroke-width:2px,color:black
    classDef skip fill:#D3D3D3,stroke:#333,stroke-width:2px,color:black

    class A,F startEnd
    class B,C,D,E,G,L,M,O,P,Q process
    class H,J,N decision
    class I,K skip
    class R,S error
```

O deploy do blog nunca espera a distribuição, mas a distribuição só começa depois que o deploy conclui com sucesso. Falha de rede social não derruba o site.

### Componentes

| Camada      | Tecnologia              | Papel                                          |
| ----------- | ----------------------- | ---------------------------------------------- |
| Runtime     | Deno                    | Tooling, scripts, `astro check`                |
| Framework   | Astro (SSG)             | HTML estático gerado a partir de MDX e JSON    |
| Conteúdo    | MDX, JSON + Keystatic   | Posts e projetos versionados no Git; CMS local-first |
| Estilo      | Tailwind CSS            | Utility-first, tree-shaken                     |
| Hospedagem  | Cloudflare Workers      | Assets estáticos; deploy a cada push `main`    |
| Distribuição| GitHub Actions (Deno)   | Publica posts etiquetados para a rede          |
| Rede (MVP)  | LinkedIn REST API       | Post de texto via `POST /rest/posts`           |

### Condição de disparo

Um post só é distribuído sob **três** condições simultâneas:

| Situação                           | Resultado                                            |
| ---------------------------------- | ---------------------------------------------------- |
| Rascunho com tag `linkedin`        | Não distribui (anti-vazamento)                        |
| Post sem `draft` explícito         | Não distribui (gate exige `draft: false`)             |
| Post com `placeholder: true`       | Não distribui, mesmo publicado e etiquetado           |
| Publicado sem tag de rede          | Não distribui (fica só no blog)                       |
| Publicado com tag `linkedin`       | Distribui para o LinkedIn                             |
| Tag de rede sem adaptador          | Ignora a rede; registra aviso no log                  |

### Conversão do Post

| Entrada (frontmatter/HTML)   | Saída (post LinkedIn)                     |
| ---------------------------- | ----------------------------------------- |
| `title`                      | Primeira linha do post                    |
| —                            | Linha em branco após o título             |
| Corpo renderizado (achatado) | Texto, parágrafos e ordem preservados     |
| Links no corpo               | Texto do link + URL crua entre parênteses |
| `tags` temáticas             | Hashtags ao final, separadas por espaço   |
| Tag de distribuição          | Excluída — nunca vira hashtag             |

### Fluxo de Distribuição (caso feliz)

```mermaid
sequenceDiagram
    actor Autor as 👤 Autor
    participant Git as 🗂️ GitHub
    participant Actions as ⚙️ Actions
    participant Site as 🌐 Cloudflare
    participant API as 🔗 LinkedIn API
    participant Mail as 📧 E-mail — pós-MVP

    Autor->>Git: merge na main<br/>(draft: false + tag linkedin)

    Git-->>Site: deploy SSG
    Note over Site: post online
    Site-->>Git: deploy concluído com sucesso
    Git->>+Actions: workflow_run (ou dispatch manual)
    Actions->>Actions: varredura de src/content/blog/*.mdx
    Actions->>Actions: gate: draft, placeholder e tag

    alt Post não elegível ou já distribuído
        Actions-->>Git: ignora/pula (sem POST)
    else Post elegível e ainda não distribuído
        Actions->>Actions: build Astro + achatar HTML
        Actions->>+API: POST /rest/posts<br/>(commentary, author, headers)
        API-->>-Actions: 201 Created<br/>x-restli-id
        Actions->>Git: PR do .content-delivery.json
        Actions->>Actions: step summary
    end
    Actions-->>-Git: fim do run

    opt Falha persistente após retries — pós-MVP
        Actions->>Mail: notificação de falha
    end
```

## Secrets e Segurança

| Secret                   | Uso                                                              |
| ------------------------ | ---------------------------------------------------------------- |
| `LINKEDIN_ACCESS_TOKEN`  | Obrigatório no MVP; token de 60 dias renovado via fluxo 3-legged |
| `LINKEDIN_CLIENT_ID`     | Só para refresh via MDP (fase futura)                            |
| `LINKEDIN_CLIENT_SECRET` | Só para refresh via MDP (fase futura)                            |
| `LINKEDIN_REFRESH_TOKEN` | Só com app aprovado no MDP (fase futura)                         |
| `SMTP_*`                 | Notificação por e-mail (pós-MVP)                                 |

Regras:
- secrets só nos GitHub Secrets, nunca no repositório nem no servidor pessoal;
- `publish` só roda na `main` (nunca em PR aberto);
- escopo do token: `w_member_social` para publicar, mais `openid` e `profile` para o `/v2/userinfo`;

## Inbound → Outbound

O modelo de "agregador" original (redes sociais → blog) foi substituído pelo modelo de distribuição (blog → redes sociais). Comparação:

| Dimensão            | Antes (`INITIAL_CONTEXT.md`)        | Agora                                |
| ------------------- | ----------------------------------- | ------------------------------------ |
| Direção do fluxo    | Redes → blog (agregar)              | Blog → redes (distribuir)            |
| Fonte canônica      | Incerta (conteúdo nascia fora)      | Blog (única origem)                  |
| Executor            | Servidor (cron + webhook)            | GitHub Actions (deploy verde + dispatch) |
| Relação com a rede  | Destino: recebia conteúdo           | Origem: envia conteúdo (atualmenteLinkedIn)|
| Papel das tags      | Origem (`#linkedin` = veio de lá)   | Rota + tema (`#linkedin` = vai p/ lá)|
| Rascunho            | Autogerado, exige aprovação         | Autor escreve e troca `draft`        |
| Limite operacional  | Servidor 24/7, APIs fechadas        | Runner efêmero, OAuth auditável      |

---
IvanPSG © 2026
Licença do Conteúdo: [`LICENSE_CONTENT`](LICENSE_CONTENT.md)
