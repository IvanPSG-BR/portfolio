# Architecture

<!-- Escopo: fluxo, funcionamento e Ops do sistema de conteúdo e distribuição.
     Este documento é a fonte de verdade técnica e foi escrito para consumo
     por agentes de IA. -->

## 1. Visão Geral

O blog é a fonte canônica de conteúdo. Posts nascem no repositório, via
Keystatic ou edição direta de MDX, e são distribuídos para redes sociais
quando atendem simultaneamente a três condições: estão publicados
(`draft: false`), não são placeholders (`placeholder` ausente ou `false`) e
carregam uma tag de rede (ex.: `linkedin`).

A distribuição roda em GitHub Actions, disparada depois que o deploy da
`main` conclui com sucesso (`workflow_run`) e, manualmente, via
`workflow_dispatch`.
Não existe coleta inbound. O agregador original — cron no homelab monitorando
redes via scraping — foi abandonado por limitações técnicas externas: APIs
fechadas e scraping instável de LinkedIn/Instagram não sustentam consumo
confiável e durável.

O princípio central é que o Git é a origem de tudo. Cada post publicado é um
commit na `main`, e a distribuição é consequência determinística desse commit,
nunca um processo paralelo com estado próprio. Site e pipeline são
desacoplados: o deploy do blog não espera nem depende da distribuição.

O diagrama do fluxo completo e a comparação com o modelo anterior estão em
./README.md.

## 2. Componentes

### 2.1 Site

Site público 100% estático. Stack: Deno como runtime de tooling e scripts,
Astro (SSG) para gerar HTML a partir de MDX, Keystatic como CMS file-based
local-first, e Cloudflare Workers com assets estáticos para hospedagem com
CDN global e deploy automático a cada push na `main`. O site não conhece o
pipeline de distribuição; a única interface entre os dois é o repositório Git.

### 2.2 Pipeline de distribuição

[Workflow de distribuição](.github/workflows/delivery.yml), disparado depois
que o deploy da `main` conclui com sucesso (`workflow_run`) e, manualmente,
por `workflow_dispatch` com `slug` opcional.
Seis etapas: (1) varrer todos os posts de `src/content/blog/` e aplicar o
gate de cada um (§3.3); (2) pular os já registrados no índice (§3.4, §6.4);
(3) converter o HTML renderizado do post para o formato da rede (§4);
(4) publicar via API com retry e backoff (§6); (5) reportar com log
estruturado e step summary (notificação por e-mail: pós-MVP);
(6) registrar a distribuição (§3.4).

A detecção é por varredura completa, não por diff de commits: é idempotente,
funciona igual em `workflow_run` e `workflow_dispatch`, e não depende do
histórico do Git. O custo de ler poucos arquivos MDX é desprezível.

O script roda em Deno no runner e lê o frontmatter dos MDX diretamente, sem
depender do schema do Astro. O build do Astro é usado apenas para produzir o
HTML renderizado do post, que a conversão (§4) achata.

### 2.3 LinkedIn (rede do MVP)

Publicação via Posts API: `POST https://api.linkedin.com/rest/posts`. Além de
`Authorization: Bearer` e `Content-Type: application/json`, dois headers são
obrigatórios: `Linkedin-Version: YYYYMM` e `X-Restli-Protocol-Version: 2.0.0`.
A versão da API é fixada em uma constante do adaptador e revisada a cada
trimestre, porque o LinkedIn desativa cada versão após cerca de um ano.

O corpo é JSON com `author` (URN do autor, `urn:li:person:{id}`),
`commentary` (texto puro), `visibility: "PUBLIC"`,
`content-delivery.feedDelivery: "MAIN_FEED"`,
`lifecycleState: "PUBLISHED"` e `isReshareDisabledByAuthor: false`. Sucesso
retorna `201 Created`, e o identificador do post vem no header `x-restli-id`
(`urn:li:share:...`), não no corpo da resposta. A URL pública é montada como
`https://www.linkedin.com/feed/update/{urn}`.

O LinkedIn não renderiza Markdown nem HTML, então a API recebe apenas o texto
final já achatado pela conversão (§4). O campo `commentary` tem limite de
3.000 caracteres para membros pessoais; a API não informa o número no erro
(`FIELD_LENGTH_TOO_LONG`), então o pipeline valida o tamanho antes do POST
(§4.3).

Imagem entra na Fase 2 do roadmap (§10), ainda dentro do MVP, a ser desenhada
logo após a validação do fluxo de texto.

## 3. Fluxo de Publicação

### 3.1 Rascunho e publicado

O campo `draft` no frontmatter controla a publicação no site. Com
`draft: true`, o post não é renderizado no site publicado e nunca é
distribuído; serve para preparação e revisão. Com `draft: false`, entra no
próximo deploy do site e fica elegível à distribuição, ainda condicionado à
tag de rede (§3.3).

O schema exige `draft` explícito (`z.boolean()`), sem default: publicar é ato
intencional, e omitir o campo quebra o build. O pipeline lê o frontmatter
bruto dos MDX e exige `draft === false` estrito, então um post sem `draft`
explícito nunca é distribuído. A transição é sempre deliberada pelo autor,
que troca o campo (no Keystatic ou na edição direta) e mergeia o PR na
`main`. O merge na `main` é o marco de publicação para o site; a rede recebe
o post depois que o deploy do site conclui.

### 3.2 Gatilho

O merge do PR na `main` dispara o deploy no Cloudflare Workers. O workflow
`delivery.yml` roda depois, via `workflow_run`, somente quando o deploy
conclui com sucesso; o post entra no site antes de ir para as redes
etiquetadas. `workflow_dispatch` cobre a re-execução manual (ex.: após
renovar o token), sempre a partir da `main`.
A distribuição não bloqueia o site: se ela falhar, o post já está
publicado; falha de rede social jamais atrasa ou derruba o blog. O inverso é
intencional: deploy vermelho não publica na rede.

### 3.3 Gate de disparo (três condições)

Um post é distribuído se, e somente se:

```text
distribuir(post) = (post.draft === false)         // estrito: ausente não passa
                   AND (post.placeholder !== true) // placeholders nunca vão à rede
                   AND (post.tags ∩ DISTRIBUTION_TAGS ≠ ∅)
```

Casos: rascunho com tag de rede não distribui (anti-vazamento); post sem
`draft` explícito não distribui; post placeholder não distribui mesmo com
`draft: false` e tag de rede; publicado sem tag de rede não distribui e fica
só no blog; publicado com tag distribui para a rede correspondente; tag de
rede sem adaptador implementado é ignorada com aviso no log; post com duas
tags de rede distribui para ambas quando os adaptadores existirem.

A checagem protege dos dois lados: rascunho nunca vaza para a rede, e a
distribuição nunca é surpresa — quem decide se o post vai para o LinkedIn é a
tag escrita no próprio post, em conjunto com `draft: false`. Posts
placeholder (`placeholder: true`) ficam de fora mesmo que tenham a tag.

### 3.4 Estado pós-distribuição

A cada publicação bem-sucedida o pipeline registra o `postId` retornado pela
API, a URL do post na rede e o timestamp.

O registro vive em um arquivo de índice versionado,
`src/content/blog/.content-delivery.json`, um map de slug para redes e
`RemotePostRef` (schema em §8.2).

Alternativas descartadas: PR automático do bot alterando o frontmatter
re-dispara o workflow (loop), infla a história do Git e colide com edição
simultânea do autor; guardar só em logs do Actions perde a consulta futura
(ex.: badge "Também no LinkedIn" no template) e expira com os runs. O índice
é atualizado por um PR de branch do bot (job `index-pr`), nunca por push
direto na `main`. O `deno-deploy.yml` ignora o índice via `paths-ignore`,
então o merge desse PR não re-dispara o deploy; como o `delivery.yml` só roda
depois de um deploy, o merge do índice também não re-dispara a
distribuição: sem loop, idempotente e auditável. O índice é sempre
publicado como artifact, mesmo em falha, para recuperação manual. O
`[skip ci]` foi removido; o GitHub Actions não o honra.

## 4. Conversão (HTML renderizado → LinkedIn)

A conversão é determinística, sem LLM. O contrato: `title` vira a primeira
linha do post; abaixo dele entra uma linha em branco; o corpo do post — já
renderizado em HTML e achatado (§4.1) — entra como texto, com parágrafos e
ordem; links mantêm o texto e a URL crua no ponto onde apareciam; tags
temáticas viram hashtags ao final, separadas por espaço; a tag de
distribuição é excluída e nunca vira hashtag.

### 4.1 Regras

Renderiza primeiro, achata depois. O pipeline executa o build do Astro e lê
o HTML renderizado do post (o `<article>`), e cada componente customizado
deve declarar um fallback textual. Depois, HTML vira texto puro: `<p>` vira
parágrafo com quebra dupla; `<a>` mantém o texto do link e acrescenta a URL
crua entre parênteses; `<pre>` e `<code>` viram bloco de texto simples sem
destaque de sintaxe; `<img>` é omitido na Fase 1; `<strong>` e `<em>`
conservam o texto e descartam o markup.

Hashtags ao final seguem a ordem escrita no frontmatter, prefixadas com `#`.
Hashtag é texto literal no `commentary`: o LinkedIn hiperlinka automaticamente
qualquer palavra iniciada por `#`, sem annotation especial no payload (menções
com `@[Nome](urn:li:...)` existem, mas não são usadas). A tag de distribuição
(`linkedin`) é filtrada antes: seu papel é rotear, não marcar presença na rede.
Não há adaptação de tom nem resumo automático — o texto do blog é o texto do
post na rede, por consistência editorial.

### 4.2 Exemplo

Entrada (`meu-post.mdx`):

```md
---
title: Como automatizei backups no meu homelab
tags: [homelab, backup, automação, linkedin]
draft: false
---

Rodar backup manual toda semana não escala.

Implementei um script de **[rsync](https://rsync.samba.org)** + cron que
empacota os volumes e envia para o storage remoto.
```

Saída (payload LinkedIn):

```text
Como automatizei backups no meu homelab

Rodar backup manual toda semana não escala.

Implementei um script de rsync (https://rsync.samba.org) + cron que
empacota os volumes e envia para o storage remoto.

#homelab #backup #automação
```

### 4.3 Limite de tamanho

O LinkedIn aceita 3.000 caracteres para membros pessoais. O adaptador valida o
tamanho antes do POST, porque a API responde apenas `400
FIELD_LENGTH_TOO_LONG` sem informar o máximo. Post que excede não é truncado
automaticamente: a distribuição daquele post falha com erro de validação
explícito, visível no step summary (§6.3), para o autor encurtar e
re-executar. Cortar sem revisão é pior que adiar; a decisão de corte é
editorial e humana.

### 4.4 Sentido único

Não existe sincronização de rede para blog. Post feito direto no LinkedIn não
migra para cá; se algo publicado na rede precisa viver no blog, o autor o
reescreve como post original. O blog é o único ponto de entrada de conteúdo,
o que elimina o problema de precedência que o agregador inbound carregava.

## 5. Taxonomia de Tags

Dois papéis convivem no mesmo campo `tags`.

### 5.1 Tags temáticas

Definem o tópico do post (`linux`, `docker`, `carreira` e afins), aparecem no
blog como filtros da timeline e viram hashtags no post distribuído (§4).

### 5.2 Tags de distribuição

Definem para qual rede o post viaja e ficam num vocabulário reservado, com
fonte única. Código *exemplo*:

```ts
// src/content-delivery/routes.ts
export const DISTRIBUTION_TAGS = {
  linkedin: "linkedin", // única rede ativa
} as const;

export type ContentDeliveryTag =
  (typeof DISTRIBUTION_TAGS)[keyof typeof DISTRIBUTION_TAGS];
```

Post sem tag de distribuição existe só no blog; é o caso comum, nem todo post
precisa estar na rede. Post com tag de rede sem adaptador implementado é
ignorado com aviso no log; nunca se publica em plataforma cujo adaptador não
existe. Adicionar uma rede nova é opcional e, se isso for decidido, exige um
arquivo de adaptador (§5.3) e uma linha em `routes.ts`; o workflow não muda.

### 5.3 Contrato do adaptador

Código *exemplo*:

```ts
// src/content-delivery/adapters/types.ts
import type { ContentDeliveryTag } from "../routes.ts";

export interface RemotePostRef {
  postId: string;
  url: string;
  deliveredAt: string; // ISO-8601
}

export interface ConvertedPost {
  slug: string;
  title: string;
  bodyText: string;      // HTML do post já achatado (§4)
  hashtags: string[];    // tags temáticas, sem a tag de distribuição
  contentDeliveryTags: ContentDeliveryTag[]; // para onde o post vai
}

export interface DistributorAdapter {
  readonly rede: ContentDeliveryTag;

  /** Monta o texto final da rede a partir do post convertido (§4). */
  serialize(post: ConvertedPost): string;

  /** Publica na rede. Deve distinguir falha retryável de terminal. */
  publish(text: string): Promise<RemotePostRef>;

  /** Valida credenciais antes de processar o lote. */
  health(): Promise<boolean>;

  // Fase 2: publicar com imagem — ver roadmap §10
}
```

A conversão (§4) vive em `convert.ts` e é reutilizável por qualquer rede; o
adaptador `adapters/linkedin.ts` consome o `ConvertedPost`, monta o texto
final e `publish` como `POST https://api.linkedin.com/rest/posts` (retry
encapsulado, §6), montando `RemotePostRef` a partir do header `x-restli-id` e
da URL pública. Redes futuras seguem o mesmo contrato, sem tocar no motor do
workflow.

## 6. Resiliência e Falhas

### 6.1 Estratégia

Estratégia: retry com backoff progressivo e, depois, falha terminal reportada
no step summary (notificação por e-mail: pós-MVP). Uma tentativa inicial mais
três retries, com esperas de 10s, 60s e 300s. Um `429` com header
`Retry-After` é respeitado quando o valor for maior que o backoff local. Erro
`4xx` de conteúdo (limite excedido, payload inválido) não faz retry, porque
retry não resolve problema de conteúdo; falha terminal registrada. `403` não
faz refresh: é falha de escopo ou permissão (`w_member_social` ausente, autor
diferente do dono do token), então falha terminal com diagnóstico explícito.
`401` é falha terminal com instrução explícita para renovar o
`LINKEDIN_ACCESS_TOKEN`; refresh programático só existe com aprovação no MDP
(§D5), então o MVP não tenta renovar. `5xx` é retryável.

### 6.2 Graceful degradation

Se o LinkedIn falhar, o post já está no site, porque o deploy do site é
independente (§3.2). O run falha limpo, o índice simplesmente não registra o
item (ausência = não distribuído) e o step summary mostra o erro; nada muda
no blog. Access token expirado (vida de 60 dias) sem refresh disponível é
incidente de distribuição, não de disponibilidade: o run termina com a
instrução de renovação.

Não há retry infinito: jobs do Actions são efêmeros, e após o ciclo de retries
(§6.1) o run termina. A re-distribuição é manual: corrigir token ou texto e rodar
`workflow_dispatch` com entrada `slug=<post>`. O workflow é idempotente
(§6.4), então re-entrância é segura.

### 6.3 Observabilidade

Log estruturado em JSON por tentativa, com slug, rede, endpoint, status,
duração, motivo da falha ou `RemotePostRef` de sucesso. Step summary via
`$GITHUB_STEP_SUMMARY` ao fim do run, em tabela Markdown com post, rede,
status e URL/erro; esse resumo é o painel do MVP, e a página de runs é
pública no repositório, servindo como case de automação documentada.
Notificação por e-mail fica para o pós-MVP; no MVP, o step summary e os
logs do run são a fonte de verdade.

### 6.4 Idempotência

`delivery.ts` lê o índice `.content-delivery.json` e pula posts que já têm
`postId` registrado naquela rede. Re-execução pode rodar quantas vezes for
necessário sem duplicar publicações.

## 7. Decisões Arquiteturais (ADRs condensados)

### D1 — GitHub Actions, não homelab, como motor de distribuição

O plano original (inbound) previa cron no homelab; era preciso um executor
para o outbound. A decisão foi rodar a distribuição como workflow no
Actions, disparado depois que o deploy da `main` conclui com sucesso.
Alternativas: homelab exigiria um daemon observando o próprio repo para
acionar o que já é nativo do Git, camada extra
sem ganho; Cloudflare Worker via deploy hook é viável, mas tira os logs do
GitHub, onde o Actions já documenta a automação publicamente. Consequência:
elimina servidor intermediário e superfície de credenciais fora do GitHub, e
o log do run vira evidência pública do case.

### D2 — Tags como rotas de distribuição (não config separada)

Era preciso declarar, por post, para onde ele viaja. A decisão foi reusar o
campo `tags` como vocabulário de distribuição (§5.2). Alternativas: booleano
por rede (`distribuirNoLinkedin?: boolean`) cria um campo novo por rede e não
escala; arquivo de config separado separa a intenção do post, criando dois
arquivos a editar onde bastaria um e abrindo brecha de esquecimento.
Consequência: o autor já edita tags no Keystatic, então há zero fricção e a
decisão de distribuição fica visível junto do conteúdo. Risco de colisão
entre tema e rede mitigado pelo vocabulário pequeno e reservado.

### D3 — Post de texto no LinkedIn primeiro (não artigo long-form)

A API aceita post curto (`commentary`) e artigo long-form. A Fase 1 publica
`commentary` (texto). Artigo long-form expõe mais, porém exige endpoint e
formato próprios, aprovação de HTML e mais superfície de falha. Consequência:
caminho mínimo para validar a cadeia inteira (gatilho, varredura, conversão,
OAuth, publicação, log) sem misturar complexidade de formatação. Long-form
fica adiado.

### D4 — Deploy concluído como gatilho

Alternativas eram polling do repositório ou webhook do Keystatic. O workflow
dispara com `workflow_run` do deploy da `main` concluído com sucesso e com
`workflow_dispatch` manual. Keystatic é local-first e não emite evento para
fora, e polling retardaria o que o Git já entrega no instante do push.
Consequência: a distribuição só começa quando o post já está no ar; o
merge na `main` continua sendo o evento de publicação do site, mas a rede
não é disparada em paralelo (§3.2).

### D5 — Access token de 60 dias no MVP, refresh só com MDP

Era preciso decidir como o pipeline se autentica sem servidor persistente. A
decisão é guardar um access token de 60 dias nos GitHub Secrets e renová-lo
manualmente (fluxo 3-legged rodado uma vez, token colado no secret), com o
workflow falhando de forma explícita quando o token expira. Alternativas:
refresh token programático é exclusivo de parceiros aprovados no Marketing
Developer Platform (MDP), fora do alcance de um app self-serve; um proxy OAuth
no homelab reintroduz o servidor always-on que D1 eliminou; renovar a cada run
seria impossível sem refresh. Consequência: um lembrete operacional a cada ~60
dias (registrado no README), custo aceitável para um pipeline de um autor; se
o app for aprovado no MDP depois, o adaptador passa a usar refresh token sem
mudar o contrato nem o workflow.

## 8. Modelo de Dados

### 8.1 Frontmatter do post

*Exemplo*:

```ts
// src/content.config.ts — collection blog
const blogSchema = z.object({
  title: z.string(),
  summary: z.string(),
  publishedAt: z.coerce.date(),
  draft: z.boolean(), // obrigatório: publicar é ato intencional
  pinned: z.boolean().default(false),    // post fixado na timeline
  placeholder: z.boolean().default(false), // demonstração; nunca distribui
  tags: z.array(z.string()).default([]), // tematicas + distribuicao (§5)
  // O campo `source` ainda existe no schema atual; a remoção é Fase 3
  // (Apendice A).
});
```

### 8.2 Índice de distribuição

Arquivo `src/content/blog/.content-delivery.json`. Cada slug pode ter registro de
distribuição em 0, 1 ou N redes; a ausência da chave significa ainda não
distribuído. Formato:

```jsonc
{
  "posts": {
    "como-automatizei-backups": {
      "linkedin": {
        "postId": "urn:li:share:6864768486615375872",
        "url": "https://www.linkedin.com/feed/update/urn:li:share:6864768486615375872",
        "deliveredAt": "2026-12-08T19:02:11Z"
      }
    }
  }
}
```

## 9. Segurança e Operações

Secrets ficam só nos GitHub Secrets do repositório, nunca no repositório nem
no homelab (§D1): `LINKEDIN_ACCESS_TOKEN` (token de 60 dias, renovado
manualmente pelo fluxo 3-legged) é o único obrigatório no MVP.
`LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` e `LINKEDIN_REFRESH_TOKEN` só
entram se houver refresh via MDP (Fase futura). Credenciais SMTP ficam para o
pós-MVP, junto da notificação por e-mail.

Escopo OAuth do token: `w_member_social` para publicar, mais `openid` (e
`profile`, para os campos de perfil) porque o `author` do post é
`urn:li:person:{sub}`, e o `sub` vem de
`GET https://api.linkedin.com/v2/userinfo`. O escopo `r_liteprofile` está
obsoleto e não é usado, e `r_member_social` — que leria posts do membro — é
restrito a usuários aprovados e desnecessário aqui.

O workflow só dispara após deploy bem-sucedido da `main` (`workflow_run`) e
em `workflow_dispatch`; PRs de fork não o acionam, e Secrets não são expostos
a `pull_request` de terceiros.

Gates de segurança: `publish` só roda na `main`, nunca em branch de edição
nem em PR aberto; `draft: false` + `placeholder` diferente de `true` + tag de
rede é o único caminho para disparo público; re-execução via
`workflow_dispatch` é autenticada pelo GitHub, sem endpoint HTTP aberto que
acione a distribuição.

## 10. Roadmap da Distribuição

Fases 1–3 compõem o MVP; a Fase 4 é pós-MVP.

Fase 1 (MVP): texto no LinkedIn. Critério de conclusão: escrever um post,
mergear e ver o post de texto no LinkedIn com resumo no run. Inclui gate
(§3.3), conversão (§4), adaptador único `linkedin`, retry/backoff (§6.1) e
idempotência (§6.4). O site não exibe a URL do LinkedIn neste momento.

Fase 2 (MVP): imagem junto ao texto, a definir após validar a Fase 1. Pontos
a decidir: como o autor declara a imagem (campo `image` no frontmatter com
caminho relativo ao diretório do post, ou convenção
`assets/<slug>/cover.jpg`); upload via Images API
(`POST https://api.linkedin.com/rest/images?action=initializeUpload` com
`owner` igual ao URN do autor, que retorna `uploadUrl` e o URN
`urn:li:image:...`; o binário sobe por `PUT` na `uploadUrl`), e o post inclui
`content.media.id` com esse URN; comportamento do limite de 3.000 caracteres
em posts com mídia.

Fase 3 (MVP): badge de distribuição no site, usando `.content-delivery.json` para
renderizar "Também no LinkedIn" (link) na página do post, fechando o ciclo
entre as duas superfícies. Inclui a limpeza do schema: remoção do campo
`source`. O `draft` já é obrigatório e explícito desde o MVP.

Fase 4 (pós-MVP): tipos de post com estruturas textuais diferentes. Campo
`type` no frontmatter do blog (enum como `explicativo`, `comparativo`,
`relato`, `tutorial`), cada valor associado a um template de seções no corpo
do MDX. No MVP o corpo é livre, e o template `src/content/templates/blog.mdx`
já registra o campo como comentário. O `type` organiza apenas a escrita no
blog: a conversão para redes (§4) continua determinística e não altera o
texto do LinkedIn.

Notificação por e-mail de falhas fica para o pós-MVP.

## Apêndice A — Do agregador (inbound) ao distribuidor (outbound)

O plano em `.agents/INITIAL_CONTEXT.md` (§2–§5) definia o blog como agregador
inbound: um script cron no homelab monitorava redes sociais
(LinkedIn/Instagram via RSS ou scraper), detectava posts novos, salvava como
rascunho no repositório e chamava um webhook do Cloudflare para rebuild. O
autor aprovava manualmente, e a tag `linkedin` ou `instagram` marcava a
origem.

O modelo foi abandonado por depender de APIs sociais fechadas e instáveis
(scraping frágil, rate limits, mudanças frequentes) e de um servidor próprio
sempre ligado para coleta externa — alto custo de Ops para um problema que o
fluxo inverso resolve sem nenhuma dessas partes: se o blog é a fonte, não há
o que monitorar.

Consequências no código, como transição necessária. O campo `source` com
enum `original`, `linkedin` e `instagram` (`src/content.config.ts`) perde
sentido porque tudo passa a ser original. Ele **ainda existe no código** e
só será removido na Fase 3 (§10), junto da adaptação dos badges; o pipeline
não o lê. Os posts de blog existentes
hoje são placeholders de demonstração do modelo antigo, não conteúdo real:
serão descartados e substituídos por conteúdo real sob esta arquitetura, sem
migração. O trecho de `sourceLabel` em `src/pages/blog/index.astro` e
`src/pages/blog/[slug].astro`, que hoje renderiza badges de origem, pode ser
adaptado na Fase 3 (§10) para exibir badge de distribuição lido do índice
(§8.2).

O README.md compara os dois modelos lado a lado.

