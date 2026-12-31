# Architecture

<!-- Escopo: fluxo, funcionamento e Ops do sistema de conteúdo e distribuição.
     Este documento é a fonte de verdade técnica e foi escrito para consumo
     por agentes de IA. ADRs em `.docs/adr/` -->

## 1. Visão Geral

O blog é a fonte canônica de conteúdo. Posts nascem no repositório, via Keystatic ou edição direta de MDX, e são distribuídos para redes sociais quando atendem simultaneamente a três condições: estão publicados (`draft: false`), não são placeholders (`placeholder` ausente ou `false`) e carregam uma tag de rede (ex.: `linkedin`).

A distribuição roda em GitHub Actions, disparada depois que o deploy da `main` conclui com sucesso (`workflow_run`) e, manualmente, via `workflow_dispatch`. Não existe coleta inbound. O agregador original — cron no servidor pessoal monitorando redes via scraping — foi abandonado por limitações técnicas externas: APIs fechadas e scraping instável de LinkedIn/Instagram não sustentam consumo confiável e durável.

O princípio central é que o Git é a origem de tudo. Cada post publicado é um commit na `main`, e a distribuição é consequência determinística desse commit, nunca um processo paralelo com estado próprio. Site e pipeline são desacoplados: o deploy do blog não espera nem depende da distribuição.

O diagrama do fluxo completo e a comparação com o modelo anterior estão em ./README.md.

## 2. Componentes

### 2.1 Site

Site público 100% estático. Stack: Deno como runtime de tooling e scripts, Astro (SSG) para gerar HTML a partir de MDX, Keystatic como CMS file-based local-first, e Cloudflare Workers com assets estáticos para hospedagem com CDN global e deploy automático a cada push na `main`. O site não conhece o pipeline de distribuição; a única interface entre os dois é o repositório Git.

O site se organiza em três lentes de subárea — Suporte, Dev e Automação — com home própria (`/suporte`, `/dev`, `/automacao`) e catálogo aninhado (`/[lente]/projetos`). Eyebrow e hero são fixos e generalistas; a lente ativa troca apenas o painel e os cards Explore, via configuração única, e vive na URL. O switch é navegação real entre rotas, com `ClientRouter` (View Transitions) e scripts inicializados em `astro:page-load`. Não existe catálogo neutro nem página de detalhe de projeto: o catálogo é inventário de cards, e cases vivem no blog. Os redirects versionados em `public/_redirects` fazem `/` e `/projetos` apontarem para Suporte, e `/projects` e `/server` redirecionarem para `/projetos`. Decisões em [`./.docs/adr/0002-lentes-e-catalogo-de-projetos.md`](./.docs/adr/0002-lentes-e-catalogo-de-projetos.md).

### 2.2 Pipeline de distribuição

Workflow no GitHub Actions, disparado depois que o deploy da `main` conclui com sucesso (`workflow_run`) e, manualmente, por `workflow_dispatch` com `slug` opcional. Seis etapas: (1) varrer todos os posts do blog e aplicar o gate de cada um (§3.3); (2) pular os já registrados no índice (§3.4, §6.4); (3) converter o HTML renderizado do post para o formato da rede (§4); (4) publicar via API com retry e backoff (§6); (5) reportar com log estruturado e step summary (notificação por e-mail: pós-MVP); (6) registrar a distribuição (§3.4).

A detecção é por varredura completa, não por diff de commits: é idempotente, funciona igual em `workflow_run` e `workflow_dispatch`, e não depende do histórico do Git. O custo de ler poucos arquivos MDX é desprezível.

A distribuição roda em Deno no runner e lê o frontmatter dos MDX diretamente, sem depender do schema do Astro. O build do Astro é usado apenas para produzir o HTML renderizado do post, que a conversão (§4) achata.

### 2.3 LinkedIn (rede do MVP)

A publicação usa a Posts API do LinkedIn: um post de texto curto (`commentary`) com visibilidade pública. O adaptador encapsula o contrato da API — endpoint, headers, corpo e leitura da resposta —, e a versão da API é fixada e revisada a cada trimestre, porque o LinkedIn desativa cada versão após cerca de um ano.

O LinkedIn não renderiza Markdown nem HTML, então a API recebe apenas o texto final já achatado pela conversão (§4). O campo de texto tem limite de 3.000 caracteres para membros pessoais; a API não informa o número no erro, então o pipeline valida o tamanho antes do envio (§4.2).

Imagem entra na Fase 2 do roadmap (§10), ainda dentro do MVP, a ser desenhada logo após a validação do fluxo de texto.

## 3. Fluxo de Publicação

### 3.1 Rascunho e publicado

O campo `draft` no frontmatter controla a publicação no site. Com `draft: true`, o post não é renderizado no site publicado e nunca é distribuído; serve para preparação e revisão. Com `draft: false`, entra no próximo deploy do site e fica elegível à distribuição, ainda condicionado à tag de rede (§3.3).

O schema exige `draft` explícito, sem default: publicar é ato intencional, e omitir o campo quebra o build. O pipeline lê o frontmatter bruto dos MDX e exige `draft: false` explícito, então um post sem `draft` nunca é distribuído. A transição é sempre deliberada pelo autor, que troca o campo (no Keystatic ou na edição direta) e mergeia o PR na `main`. O merge na `main` é o marco de publicação para o site; a rede recebe o post depois que o deploy do site conclui.

### 3.2 Gatilho

O merge do PR na `main` dispara o deploy no Cloudflare Workers. O workflow de distribuição roda depois, via `workflow_run`, somente quando o deploy conclui com sucesso; o post entra no site antes de ir para as redes etiquetadas. `workflow_dispatch` cobre a re-execução manual (ex.: após renovar o token), sempre a partir da `main`. A distribuição não bloqueia o site: se ela falhar, o post já está publicado; falha de rede social jamais atrasa ou derruba o blog. O inverso é intencional: deploy vermelho não publica na rede.

### 3.3 Gate de disparo (três condições)

Um post é distribuído se, e somente se, atende às três condições:

- está publicado com `draft: false` explícito (campo ausente não passa);
- não é placeholder (`placeholder` ausente ou `false`);
- carrega ao menos uma tag de rede do vocabulário reservado (§5.2).

Casos: rascunho com tag de rede não distribui (anti-vazamento); post sem `draft` explícito não distribui; post placeholder não distribui mesmo com `draft: false` e tag de rede; publicado sem tag de rede não distribui e fica só no blog; publicado com tag distribui para a rede correspondente; tag de rede sem adaptador implementado é ignorada com aviso no log; post com duas tags de rede distribui para ambas quando os adaptadores existirem.

A checagem protege dos dois lados: rascunho nunca vaza para a rede, e a distribuição nunca é surpresa — quem decide se o post vai para o LinkedIn é a tag escrita no próprio post, em conjunto com `draft: false`. Posts placeholder ficam de fora mesmo que tenham a tag.

### 3.4 Estado pós-distribuição

A cada publicação bem-sucedida o pipeline registra o identificador retornado pela API, a URL do post na rede e o timestamp.

O registro vive em um índice versionado no repositório (`src/content/blog/.content-delivery.json`), um map de slug para redes e o registro remoto correspondente (§8.2).

Alternativas descartadas: PR automático do bot alterando o frontmatter re-dispara o workflow (loop), infla a história do Git e colide com edição simultânea do autor; guardar só em logs do Actions perde a consulta futura (ex.: badge "Também no LinkedIn" no template) e expira com os runs. O índice é atualizado por um PR de branch do bot, nunca por push direto na `main`. O deploy do site ignora alterações do índice, então o merge desse PR não re-dispara o deploy; como a distribuição só roda depois de um deploy, o merge do índice também não re-dispara a distribuição: sem loop, idempotente e auditável. O índice é sempre publicado como artifact, mesmo em falha, para recuperação manual.

## 4. Conversão (HTML renderizado → rede)

A conversão é determinística, sem LLM. O contrato: `title` vira a primeira linha do post; abaixo dele entra uma linha em branco; o corpo do post — já renderizado em HTML e achatado (§4.1) — entra como texto, com parágrafos e ordem; links mantêm o texto e a URL crua no ponto onde apareciam; tags temáticas viram hashtags ao final, separadas por espaço; a tag de distribuição é excluída e nunca vira hashtag.

### 4.1 Regras

Renderiza primeiro, achata depois: o pipeline executa o build do Astro e lê o HTML renderizado do post, e cada componente customizado deve declarar um fallback textual. Depois, HTML vira texto puro: parágrafos viram blocos com quebra dupla; links mantêm o texto e acrescentam a URL crua entre parênteses; blocos de código viram texto simples sem destaque de sintaxe; imagens são omitidas na Fase 1; ênfase conserva o texto e descarta o markup.

Hashtags ao final seguem a ordem escrita no frontmatter, prefixadas com `#`. Hashtag é texto literal: o LinkedIn hiperlinka automaticamente qualquer palavra iniciada por `#`, sem annotation especial no payload (menções existem, mas não são usadas). A tag de distribuição é filtrada antes: seu papel é rotear, não marcar presença na rede. Não há adaptação de tom nem resumo automático — o texto do blog é o texto do post na rede, por consistência editorial.

### 4.2 Limite de tamanho

O LinkedIn aceita 3.000 caracteres para membros pessoais. O adaptador valida o tamanho antes do envio, porque a API responde erro sem informar o máximo. Post que excede não é truncado automaticamente: a distribuição daquele post falha com erro de validação explícito, visível no step summary (§6.3), para o autor encurtar e re-executar. Cortar sem revisão é pior que adiar; a decisão de corte é editorial e humana.

### 4.3 Sentido único

Não existe sincronização de rede para blog. Post feito direto no LinkedIn não migra para cá; se algo publicado na rede precisa viver no blog, o autor o reescreve como post original. O blog é o único ponto de entrada de conteúdo, o que elimina o problema de precedência que o agregador inbound carregava.

## 5. Taxonomia de Tags

Dois papéis convivem no mesmo campo `tags`.

### 5.1 Tags temáticas

Definem o tópico do post (`linux`, `docker`, `carreira` e afins), aparecem no blog como filtros da timeline e viram hashtags no post distribuído (§4).

### 5.2 Tags de distribuição

Definem para qual rede o post viaja e ficam num vocabulário reservado, com fonte única no código. Post sem tag de distribuição existe só no blog; é o caso comum, nem todo post precisa estar na rede. Post com tag de rede sem adaptador implementado é ignorado com aviso no log; nunca se publica em plataforma cujo adaptador não existe. Adicionar uma rede nova é opcional e, se isso for decidido, exige um adaptador novo e uma entrada no vocabulário; o workflow não muda.

### 5.3 Contrato do adaptador

A conversão (§4) produz um post convertido independente de rede: slug, título, corpo já achatado, hashtags temáticas e as tags de distribuição que indicam para onde ele vai. Cada adaptador consome esse objeto, monta o texto final da rede e publica, devolvendo o registro remoto (identificador, URL e timestamp) ou distinguindo falha retryável de terminal. Também expõe uma checagem de saúde das credenciais, executada antes de processar o lote. Redes futuras seguem o mesmo contrato, sem tocar no motor do workflow.

## 6. Resiliência e Falhas

### 6.1 Estratégia

Retry com backoff progressivo e, depois, falha terminal reportada no step summary (notificação por e-mail: pós-MVP). Uma tentativa inicial mais três retries, com esperas progressivas. Quando a API informa um tempo mínimo de espera, ele é respeitado se for maior que o backoff local. Erro de conteúdo (limite excedido, payload inválido) não faz retry, porque retry não resolve problema de conteúdo. Falha de escopo ou permissão é terminal, com diagnóstico explícito. Token expirado é falha terminal com instrução de renovação; o MVP não tenta refresh programático, que só existe com aprovação no MDP (ADR-0001 D5). Falha transitória do servidor é retryável.

### 6.2 Graceful degradation

Se a rede falhar, o post já está no site, porque o deploy do site é independente (§3.2). O run falha limpo, o índice simplesmente não registra o item (ausência = não distribuído) e o step summary mostra o erro; nada muda no blog. Token de acesso expirado (vida de 60 dias) sem refresh disponível é incidente de distribuição, não de disponibilidade: o run termina com a instrução de renovação.

Não há retry infinito: jobs do Actions são efêmeros, e após o ciclo de retries (§6.1) o run termina. A re-distribuição é manual: corrigir token ou texto e rodar `workflow_dispatch` com entrada `slug=<post>`. O workflow é idempotente (§6.4), então re-entrância é segura.

### 6.3 Observabilidade

Log estruturado em JSON por tentativa, com slug, rede, endpoint, status, duração, motivo da falha ou registro de sucesso. Step summary ao fim do run, em tabela Markdown com post, rede, status e URL/erro; esse resumo é o painel do MVP, e a página de runs é pública no repositório, servindo como case de automação documentada. Notificação por e-mail fica para o pós-MVP; no MVP, o step summary e os logs do run são a fonte de verdade.

### 6.4 Idempotência

O orquestrador lê o índice e pula posts que já têm registro naquela rede. Re-execução pode rodar quantas vezes for necessário sem duplicar publicações.

## 7. Decisões Arquiteturais

As decisões que moldaram a distribuição — motor no Actions, tags como rotas, post de texto no LinkedIn, deploy concluído como gatilho e token de 60 dias — estão registradas em [`./.docs/adr/0001-distribuicao-de-posts.md`](./.docs/adr/0001-distribuicao-de-posts.md).

As decisões de interface — identidade generalista, lentes em rotas estáticas, catálogo aninhado, ordenação por lente, inventário de projetos e cases no blog — estão registradas em [`./.docs/adr/0002-lentes-e-catalogo-de-projetos.md`](./.docs/adr/0002-lentes-e-catalogo-de-projetos.md).

## 8. Modelo de Dados

### 8.1 Post e frontmatter

Cada post vive em `src/content/blog/<slug>/index.mdx`, com seus assets em `src/content/blog/<slug>/assets/`; o nome da pasta é o slug e o id do conteúdo no Astro, preservando a rota `/blog/<slug>`. Decisão em [`./.docs/adr/0003-organizacao-de-posts-por-pasta.md`](./.docs/adr/0003-organizacao-de-posts-por-pasta.md).

Campos que o blog e a distribuição leem: `title` e `summary` (texto), `publishedAt` (data), `draft` (booleano obrigatório: publicar é ato intencional), `pinned` (fixa o post na timeline, default `false`), `placeholder` (demonstração; nunca distribui, default `false`) e `tags` (temáticas + distribuição, §5). O campo `source` ainda existe no schema atual; a remoção é Fase 3 (§10).

### 8.2 Índice de distribuição

O índice é um objeto `posts` que mapeia slug para um registro por rede. Cada slug pode ter registro em 0, 1 ou N redes; a ausência da chave significa ainda não distribuído. Cada registro guarda o identificador do post na rede, a URL pública e o timestamp de entrega em ISO-8601.

### 8.3 Coleção `projects`

O catálogo é alimentado pela coleção `projects`, separada da coleção `blog`. Cada projeto é um arquivo JSON próprio em `src/content/projects/<id>.json` — dados puros de inventário, sem corpo MDX; o nome do arquivo é o `id`. Cada projeto tem `title` com apenas o nome do projeto, `summary`, `stack`, `status`, `type` único (`servico`, `software` ou `pipeline`), `access` (`public`, `private` ou `none`), `url` obrigatória apenas para acesso público, `repository` opcional com a URL do repositório, `case` opcional com `reference("blog")`, `publishedAt`, `pinned` e `placeholder`. O prefixo de autoria do título (`Implantação do`, `Desenvolvimento do`, `Automação de`) é derivado do `type` na renderização e nunca gravado no JSON; o schema rejeita prefixo hardcoded.

A ordenação por lente é pura e acontece em build: tipo correspondente à lente primeiro, nada escondido, depois `pinned`, status (`operacional` > `experimental` > `fora de serviço`), título, data e id. O card só renderiza `Ler case` quando o post referenciado existe e está publicado (`draft: false`); case em rascunho ou ausente não gera botão. O acesso privado exibe `status · acesso restrito`; o público só renderiza URL quando o projeto é seguro e isolado. O blog permanece cronológico e não é reordenado por lente.

## 9. Segurança e Operações

Secrets ficam só nos GitHub Secrets do repositório, nunca no repositório nem no servidor pessoal (ADR-0001 D1): o token de acesso ao LinkedIn (vida de 60 dias, renovado manualmente pelo fluxo 3-legged) é o único obrigatório no MVP. Credenciais de refresh só entram se houver refresh via MDP (fase futura), e credenciais SMTP ficam para o pós-MVP, junto da notificação por e-mail.

Escopo OAuth do token: permissão de publicação para membro, mais os escopos básicos de identidade necessários para descobrir o autor do post. Escopos de leitura de posts do membro não são usados: são restritos a usuários aprovados e desnecessários aqui.

O workflow só dispara após deploy bem-sucedido da `main` (`workflow_run`) e em `workflow_dispatch`; PRs de fork não o acionam, e Secrets não são expostos a `pull_request` de terceiros.

Gates de segurança: `publish` só roda na `main`, nunca em branch de edição nem em PR aberto; `draft: false` + `placeholder` diferente de `true` + tag de rede é o único caminho para disparo público; re-execução via `workflow_dispatch` é autenticada pelo GitHub, sem endpoint HTTP aberto que acione a distribuição.

## 10. Roadmap da Distribuição

Fases 1–3 compõem o MVP; a Fase 4 é pós-MVP.

Fase 1 (MVP): texto no LinkedIn. Critério de conclusão: escrever um post, mergear e ver o post de texto no LinkedIn com resumo no run. Inclui gate (§3.3), conversão (§4), adaptador único de LinkedIn, retry/backoff (§6.1) e idempotência (§6.4). O site não exibe a URL do LinkedIn neste momento.

Fase 2 (MVP): imagem junto ao texto, a definir após validar a Fase 1. Pontos a decidir: como o autor declara a imagem, o upload via API da rede e o comportamento do limite de caracteres em posts com mídia.

Fase 3 (MVP): badge de distribuição no site, usando o índice (§8.2) para renderizar "Também no LinkedIn" (link) na página do post, fechando o ciclo entre as duas superfícies. Inclui a limpeza do schema: remoção do campo `source`. O `draft` já é obrigatório e explícito desde o MVP.

Fase 4 (pós-MVP): tipos de post com estruturas textuais diferentes. Campo `type` no frontmatter do blog (enum como `explicativo`, `comparativo`, `relato`, `tutorial`), cada valor associado a um template de seções no corpo do MDX. No MVP o corpo é livre. O `type` organiza apenas a escrita no blog: a conversão para redes (§4) continua determinística e não altera o texto do LinkedIn.

Notificação por e-mail de falhas fica para o pós-MVP.

## Apêndice A — Do agregador (inbound) ao distribuidor (outbound)

O plano original do projeto definia o blog como agregador inbound: um script cron no servidor pessoal monitorava redes sociais (LinkedIn/Instagram via RSS ou scraper), detectava posts novos, salvava como rascunho no repositório e chamava um webhook do Cloudflare para rebuild. O autor aprovava manualmente, e a tag `linkedin` ou `instagram` marcava a origem.

O modelo foi abandonado por depender de APIs sociais fechadas e instáveis (scraping frágil, rate limits, mudanças frequentes).

Consequências no código, como transição necessária. O campo `source`, com enum de origem, perde sentido porque tudo passa a ser original. Ele ainda existe no schema e só será removido na Fase 3 (§10), junto da adaptação dos badges; o pipeline não o lê. Os posts de blog existentes hoje são placeholders de demonstração do modelo antigo, não conteúdo real: serão descartados e substituídos por conteúdo real sob esta arquitetura, sem migração. Os badges de origem podem ser adaptados na Fase 3 (§10) para exibir o badge de distribuição lido do índice (§8.2).

O README.md compara os dois modelos lado a lado.
