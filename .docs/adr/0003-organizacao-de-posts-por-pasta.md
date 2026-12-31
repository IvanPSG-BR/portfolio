# ADR 0003 — Posts do blog em pasta própria

**Status:** aceito

**Contexto:** os posts do blog viviam soltos em `src/content/blog/*.mdx`, com
todos os assets compartilhando `src/content/blog/assets/`. Com poucos posts isso
é indiferente; com muitos, o diretório vira uma lista plana de arquivos sem
relação com as imagens que cada um usa, e apagar um post não apaga seus assets.
O blog precisa continuar com URL `/blog/<slug>` e o pipeline de distribuição
precisa continuar identificando o post pelo slug.

## D1 — Uma pasta por post, com `index.mdx` e assets locais

Cada post passa a viver em `src/content/blog/<slug>/index.mdx`, com seus assets
em `src/content/blog/<slug>/assets/`. O nome da pasta é o slug; o arquivo de
entrada é sempre `index.mdx`. Alternativas: manter arquivos planos e assets
globais não escala e deixa assets órfãos; nomear o arquivo com o slug dentro da
própria pasta duplica a informação do slug. Consequência: mover ou remover um
post leva seus assets junto, e os imports no MDX ficam relativos
(`./assets/...`).

## D2 — O id do conteúdo continua sendo o slug

O loader `glob` passa a casar `*/index.{md,mdx}` e gera o id removendo o sufixo
`/index.*` do caminho. Alternativas: deixar o id padrão (`<slug>/index`)
quebraria a rota `/blog/<slug>`, as referências `case: reference("blog")` dos
projetos e a comparação de slug no delivery. Consequência: a organização física
muda sem alterar URLs, referências nem o índice de distribuição, que permanece
em `src/content/blog/.content-delivery.json`.

## D3 — Pipeline e Keystatic acompanham o layout

O pipeline de distribuição passa a ler `src/content/blog/<slug>/index.mdx` e a
listar apenas subdiretórios que contenham esse arquivo, mantendo a validação de
slug. O Keystatic usa `path: "src/content/blog/*/"`, que o próprio Keystatic
interpreta como entrada em pasta com `index` e assets locais. A coleção
`projects` permanece plana (`src/content/projects/<id>.json`), porque cada
projeto é um JSON sem assets próprios. Consequência: as duas leituras do blog
(Astro e delivery) e o CMS concordam com a mesma estrutura, sem caminhos
duplicados no código.
