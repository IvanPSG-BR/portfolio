# Architecture

<!-- Escopo: fluxo, funcionamento e Ops do sistema de conteúdo e distribuição.
     Este documento é a fonte de verdade técnica e foi escrito para consumo
     por agentes de IA. -->

## 1. Visão Geral

O blog é a fonte canônica de conteúdo. Posts nascem no repositório, via
Keystatic ou edição direta de MDX, e são distribuídos para redes sociais
quando atendem simultaneamente a duas condições: estão publicados
(`draft: false`) e carregam uma tag de rede (ex.: `linkedin`).

A distribuição roda em GitHub Actions, disparada por push na branch `main`.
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
local-first, e Cloudflare Pages para hospedagem com CDN global e rebuild
automático a cada push na `main`. O site não conhece o pipeline de
distribuição; a única interface entre os dois é o repositório Git.

### 2.2 Pipeline de distribuição

Workflow `.github/workflows/distribute.yml`, disparado por push na `main`.
Seis etapas: (1) detectar posts novos ou alterados no range de commits via
diff dos arquivos em `src/content/blog/`; (2) avaliar o gate de cada post
(§3.3); (3) converter MDX para o formato da rede (§4); (4) publicar via API
com retry e backoff (§6); (5) reportar com log estruturado, step summary e
notificação (§6.3); (6) registrar a distribuição (§3.4).

O script roda em Deno no runner e reutiliza os schemas do repositório do
site: uma base de código, dois contextos de execução (build do Astro e job
de CI).

### 2.3 LinkedIn (rede do MVP)

Publicação via Posts API: `POST https://api.linkedin.com/rest/posts`. Além de
`Authorization: Bearer` e `Content-Type: application/json`, dois headers são
obrigatórios: `Linkedin-Version: YYYYMM` e `X-Restli-Protocol-Version: 2.0.0`.
A versão da API é fixada em uma constante do adaptador e revisada a cada
trimestre, porque o LinkedIn desativa cada versão após cerca de um ano.

O corpo é JSON com `author` (URN do autor, `urn:li:person:{id}`),
`commentary` (texto puro), `visibility: "PUBLIC"`,
`distribution.feedDistribution: "MAIN_FEED"`,
`lifecycleState: "PUBLISHED"` e `isReshareDisabledByAuthor: false`. Sucesso
retorna `201 Created`, e o identificador do post vem no header `x-restli-id`
(`urn:li:share:...`), não no corpo da resposta. A URL pública é montada como
`https://www.linkedin.com/feed/update/{urn}`.

O LinkedIn não renderiza Markdown nem HTML, então a API recebe apenas o texto
final já achatado pela conversão (§4). O campo `commentary` tem limite de
3.000 caracteres para membros pessoais; a API não informa o número no erro
(`FIELD_LENGTH_TOO_LONG`), então o pipeline valida o tamanho antes do POST
(§4.3).

Imagem fica fora do MVP e entra na Fase 2 do roadmap (§10), a ser desenhada
logo após a validação do fluxo de texto.

## 3. Fluxo de Publicação

### 3.1 Rascunho e publicado

Todo post tem o campo `draft` no frontmatter. Com `draft: true`, o post não é
renderizado no site publicado e nunca é distribuído; serve para preparação e
revisão. Com `draft: false`, entra no rebuild do Pages e fica elegível à
distribuição, ainda condicionado à tag de rede (§3.3).

O default do schema é `draft: true`: publicar é ato intencional, e um post
recém-criado nasce como rascunho. A transição é sempre deliberada pelo autor,
que troca o campo (no Keystatic ou na edição direta) e commita na `main`. O
push na `main` é o marco de publicação para o site e para a rede ao mesmo
tempo.

### 3.2 Gatilho

Push na `main`, seja merge de PR ou push direto. O mesmo push dispara, em
paralelo e de forma independente, o deploy no Cloudflare Pages (post aparece
no site) e o workflow `distribute.yml` (post vai para as redes etiquetadas).
Um nunca bloqueia o outro: se a distribuição falhar, o post já está publicado
no site, e falha de rede social jamais atrasa ou derruba o blog.

### 3.3 Gate de disparo (dupla condição)

Um post é distribuído se, e somente se:

```text
distribuir(post) = (post.draft == false)
                   AND (post.tags ∩ DISTRIBUTION_TAGS ≠ ∅)
```

Casos: rascunho com tag de rede não distribui (anti-vazamento); publicado sem
tag de rede não distribui e fica só no blog; publicado com tag distribui para
a rede correspondente; tag de rede sem adaptador implementado é ignorada com
aviso no log; post com duas tags de rede distribui para ambas quando os
adaptadores existirem.

A dupla checagem protege dos dois lados: rascunho nunca vaza para a rede, e a
distribuição nunca é surpresa — quem decide se o post vai para o LinkedIn é a
tag escrita no próprio post, em conjunto com `draft: false`.

### 3.4 Estado pós-distribuição

A cada publicação bem-sucedida o pipeline registra o `postId` retornado pela
API, a URL do post na rede e o timestamp.

O registro vive em um arquivo de índice versionado,
`src/content/blog/.distribution.json`, um map de slug para redes e
`RemotePostRef` (schema em §8.2).

Alternativas descartadas: PR automático do bot alterando o frontmatter
re-dispara o workflow (loop), infla a história do Git e colide com edição
simultânea do autor; guardar só em logs do Actions perde a consulta futura
(ex.: badge "Também no LinkedIn" no template) e expira com os runs. O índice
versionado fica fora do watch do workflow (o `paths` só observa `*.mdx`),
então atualizá-lo não re-dispara nada: sem loop, idempotente e auditável.

## 4. Conversão (MDX → LinkedIn)

A conversão é determinística, sem LLM. O contrato: `title` vira a primeira
linha do post; abaixo dele entra uma linha em branco; o corpo MDX é
preservado como texto, com parágrafos e ordem; links no corpo mantêm a URL
crua no ponto onde apareciam; tags temáticas viram hashtags ao final,
separadas por espaço; a tag de distribuição é excluída e nunca vira hashtag.

### 4.1 Regras

Renderiza primeiro, achata depois. O corpo MDX passa pelo pipeline normal do
Astro, e cada componente customizado deve declarar um fallback textual.
Depois, HTML vira texto puro: `<p>` vira parágrafo com quebra dupla; `<a>`
mantém a URL crua; `<pre>` e `<code>` viram bloco de texto simples sem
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

Implementei um script de rsync + cron (https://rsync.samba.org) que
empacota os volumes e envia para o storage remoto.

#homelab #backup #automação
```

### 4.3 Limite de tamanho

O LinkedIn aceita 3.000 caracteres para membros pessoais. O adaptador valida o
tamanho antes do POST, porque a API responde apenas `400
FIELD_LENGTH_TOO_LONG` sem informar o máximo. Post que excede não é truncado
automaticamente: a distribuição daquele post falha com erro de validação
explícito, e o autor é notificado (§6.3) para encurtar e re-executar. Cortar
sem revisão é pior que adiar; a decisão de corte é editorial e humana.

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
fonte única:

```ts
// src/distribution/routes.ts
export const DISTRIBUTION_TAGS = {
  linkedin: "linkedin", // ativo no MVP
  // devto: "devto",    // adicionar só quando o adaptador existir
  // bsky: "bsky",      // idem
} as const;

export type DistributionTag =
  (typeof DISTRIBUTION_TAGS)[keyof typeof DISTRIBUTION_TAGS];
```

Post sem tag de distribuição existe só no blog; é o caso comum, nem todo post
precisa estar na rede. Post com tag de rede sem adaptador implementado é
ignorado com aviso no log; nunca se publica em plataforma cujo adaptador não
existe. Adicionar rede nova exige um arquivo de adaptador (§5.3) e uma linha
em `routes.ts`; o workflow não muda.

### 5.3 Contrato do adaptador

```ts
// src/distribution/adapters/types.ts
import type { DistributionTag } from "../routes.ts";

export interface RemotePostRef {
  postId: string;
  url: string;
  distributedAt: string; // ISO-8601
}

export interface DistributorAdapter {
  readonly rede: DistributionTag;

  /** Monta o texto final da rede conforme as regras do §4. */
  serialize(post: BlogPost): string;

  /** Publica na rede. Deve distinguir falha retryável de terminal. */
  publish(text: string): Promise<RemotePostRef>;

  /** Valida credenciais antes de processar o lote. */
  health(): Promise<boolean>;

  // Fase 2: publicar com imagem — ver roadmap §10
}
```

O adaptador `adapters/linkedin.ts` implementa `serialize` com as regras do §4
e `publish` como `POST https://api.linkedin.com/rest/posts` (retry encapsulado,
§6), montando `RemotePostRef` a partir do header `x-restli-id` e da URL
pública. Redes futuras seguem o mesmo contrato, sem tocar no motor do
workflow.

## 6. Resiliência e Falhas

### 6.1 Estratégia

Estratégia: retry com backoff exponencial e, depois, notificação. Três
tentativas por chamada com backoff de 10s, 60s e 300s. Um `429` com header
`Retry-After` é respeitado quando o valor for maior que o backoff local. Erro
`4xx` de conteúdo (limite excedido, payload inválido) não faz retry, porque
retry não resolve problema de conteúdo; falha terminal notificada. `403` não
faz refresh: é falha de escopo ou permissão (`w_member_social` ausente, autor
diferente do dono do token), então falha terminal com diagnóstico explícito.
`401` tenta renovar o token uma vez (via refresh, quando existir) e,
persistindo, termina com "renovar access token". `5xx` é retryável.

### 6.2 Graceful degradation

Se o LinkedIn falhar, o post já está no site, porque o deploy do Pages é
independente (§3.2). O run falha limpo, o índice marca o item como não
distribuído e o autor é notificado; nada muda no blog. Access token expirado
(vida de 60 dias) sem refresh disponível é incidente de distribuição, não de
disponibilidade: o run termina com a instrução de renovação.

Não há retry infinito: jobs do Actions são efêmeros, e após 3 tentativas o
run termina. A re-distribuição é manual: corrigir token ou texto e rodar
`workflow_dispatch` com entrada `slug=<post>`. O workflow é idempotente
(§6.4), então re-entrância é segura.

### 6.3 Observabilidade

Log estruturado em JSON por tentativa, com slug, rede, endpoint, status,
duração, motivo da falha ou `RemotePostRef` de sucesso. Step summary via
`$GITHUB_STEP_SUMMARY` ao fim do run, informando post, rede, status e URL;
esse resumo é o painel do MVP, e a página de runs é pública no repositório,
servindo como case de automação documentada. Notificação por e-mail sempre
que o job terminar com falha (opcionalmente em sucesso também), contendo
slug, rede, motivo e comando de re-execução.

### 6.4 Idempotência

`distribute.ts` lê o índice `.distribution.json` e pula posts que já têm
`postId` válido (`status success`) naquela rede. Re-execução pode rodar sobre
qualquer janela de commits sem duplicar publicações.

## 7. Decisões Arquiteturais (ADRs condensados)

### D1 — GitHub Actions, não homelab, como motor de distribuição

O plano original (inbound) previa cron no homelab; era preciso um executor
para o outbound. A decisão foi rodar a distribuição como workflow no Actions,
disparado no push da `main`. Alternativas: homelab exigiria um daemon
observando o próprio repo para acionar o que já é nativo do Git, camada extra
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
caminho mínimo para validar a cadeia inteira (gatilho, diff, conversão,
OAuth, publicação, log) sem misturar complexidade de formatação. Long-form
fica adiado.

### D4 — Push na `main` como gatilho

Alternativas eram polling do repositório ou webhook do Keystatic. O workflow
dispara com `on.push` na `main`. Keystatic é local-first e não emite evento
para fora, e polling retardaria o que o Git já entrega no instante do push.
Consequência: publicação no site e distribuição na rede compartilham o mesmo
evento-gatilho, mas permanecem independentes (§3.2).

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

```ts
// src/content.config.ts — collection blog (rascunho do que passa a existir)
const blogSchema = z.object({
  title: z.string(),
  summary: z.string().optional(),
  publishedAt: z.coerce.date(),
  draft: z.boolean().default(true),      // seguro por padrao: rascunho
  pinned: z.boolean().default(false),    // post fixado na timeline
  tags: z.array(z.string()).default([]), // tematicas + distribuicao (§5)
  // Nao ha campo `source` — origem externa nao existe mais (Apendice A).
});
```

### 8.2 Índice de distribuição

Arquivo `src/content/blog/.distribution.json`. Cada slug pode ter registro de
distribuição em 0, 1 ou N redes; a ausência da chave significa ainda não
distribuído. Formato:

```jsonc
{
  "posts": {
    "como-automatizei-backups": {
      "linkedin": {
        "postId": "urn:li:share:6864768486615375872",
        "url": "https://www.linkedin.com/feed/update/urn:li:share:6864768486615375872",
        "distributedAt": "2026-12-08T19:02:11Z"
      }
    }
  }
}
```

## 9. Segurança e Operações

Secrets ficam só nos GitHub Secrets do repositório, nunca no repositório nem
no homelab (§D1): `LINKEDIN_ACCESS_TOKEN` (token de 60 dias, renovado
manualmente pelo fluxo 3-legged), `LINKEDIN_CLIENT_ID` e
`LINKEDIN_CLIENT_SECRET` (usados na renovação), `LINKEDIN_REFRESH_TOKEN`
(opcional; só existe se o app for aprovado no MDP) e credenciais SMTP para
notificação.

Escopo OAuth mínimo para publicar: `w_member_social`. O `author` do post é
`urn:li:person:{sub}`, e o `sub` vem de
`GET https://api.linkedin.com/v2/userinfo`, que exige `openid` (mais `profile`
para os campos de perfil). O escopo `r_liteprofile` está obsoleto e não é
usado, e `r_member_social` — que leria posts do membro — é restrito a usuários
aprovados e desnecessário aqui.

O workflow bloqueia PR de fork (condição `if: github.event_name == 'push'`), e
Secrets não são expostos a `pull_request` de terceiros.

Gates de segurança: `publish` só roda na `main`, nunca em branch de edição
nem em PR aberto; `draft: false` mais tag de rede é o único caminho para
disparo público; re-execução via `workflow_dispatch` é autenticada pelo
GitHub, sem endpoint HTTP aberto que acione a distribuição.

## 10. Roadmap da Distribuição

Fase 1 (MVP): texto no LinkedIn. Critério de conclusão: escrever um post,
mergear e ver o post de texto no LinkedIn com resumo no run. Inclui gate
duplo (§3.3), conversão (§4), adaptador único `linkedin`, retry/backoff e
notificação (§6), idempotência (§6.4). O site não exibe a URL do LinkedIn
neste momento.

Fase 2: imagem junto ao texto, a definir após validar a Fase 1. Pontos a
decidir: como o autor declara a imagem (campo `image` no frontmatter com
caminho relativo ao diretório do post, ou convenção
`assets/<slug>/cover.jpg`); upload via Images API
(`POST https://api.linkedin.com/rest/images?action=initializeUpload` com
`owner` igual ao URN do autor, que retorna `uploadUrl` e o URN
`urn:li:image:...`; o binário sobe por `PUT` na `uploadUrl`), e o post inclui
`content.media.id` com esse URN; comportamento do limite de 3.000 caracteres
em posts com mídia.

Fase 3: badge de distribuição no site, usando `.distribution.json` para
renderizar "Também no LinkedIn" (link) na página do post, fechando o ciclo
entre as duas superfícies.

Fase 4: outras redes. Adicionar `devto.ts` e `bsky.ts` sob `DistributorAdapter`
mais linhas em `DISTRIBUTION_TAGS`. Dev.to tem API aberta (cross-post de
artigo é direto); BlueSky é texto e imagem com API estável. Workflow
permanece intocado.

Fase 5: tipos de post com estruturas textuais diferentes (pós-MVP). Campo
`type` no frontmatter do blog (enum como `explicativo`, `comparativo`,
`relato`, `tutorial`), cada valor associado a um template de seções no corpo
do MDX. No MVP o corpo é livre, e o template `src/content/templates/blog.mdx`
já registra o campo como comentário. O `type` organiza apenas a escrita no
blog: a conversão para redes (§4) continua determinística e não altera o
texto do LinkedIn.

## Apêndice A — Do agregador (inbound) ao distribuidor (outbound)

O plano em `.agents/INITIAL_CONTEXT.md` (§2–§5) definia o blog como agregador
inbound: um script cron no homelab monitorava redes sociais
(LinkedIn/Instagram via RSS ou scraper), detectava posts novos, salvava como
rascunho no repositório e chamava um webhook do Cloudflare Pages para
rebuild. O autor aprovava manualmente, e a tag `linkedin` ou `instagram`
marcava a origem.

O modelo foi abandonado por depender de APIs sociais fechadas e instáveis
(scraping frágil, rate limits, mudanças frequentes) e de um servidor próprio
sempre ligado para coleta externa — alto custo de Ops para um problema que o
fluxo inverso resolve sem nenhuma dessas partes: se o blog é a fonte, não há
o que monitorar.

Consequências no código, como transição necessária. O campo `source` com
enum `original`, `linkedin` e `instagram` (`src/content.config.ts`) perde
sentido porque tudo passa a ser original, e será removido da collection e dos
templates. Os posts de blog existentes hoje são placeholders de demonstração
do modelo antigo, não conteúdo real: serão descartados e substituídos por
conteúdo real sob esta arquitetura, sem migração. O trecho de `sourceLabel`
em `src/pages/blog/index.astro` e `src/pages/blog/[slug].astro`, que hoje
renderiza badges de origem, pode ser adaptado na Fase 3 (§10) para exibir
badge de distribuição lido do índice (§8.2).

O README.md compara os dois modelos lado a lado.

