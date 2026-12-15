# ADR 0001 — Distribuição de posts para redes sociais

**Status:** aceito

**Contexto:** decisões que moldaram a distribuição do blog para redes sociais, registradas originalmente em `ARCHITECTURE.md`. O documento de arquitetura mantém apenas o fluxo e os invariantes; o detalhe de implementação vive no código.

## D1 — GitHub Actions, não servidor pessoal, como motor de distribuição

O plano original (inbound) previa cron no servidor pessoal; era preciso um executor para o outbound. A decisão foi rodar a distribuição como workflow no Actions, disparado depois que o deploy da `main` conclui com sucesso. Alternativas: servidor pessoal exigiria um daemon observando o próprio repo para acionar o que já é nativo do Git, camada extra sem ganho; Cloudflare Worker via deploy hook é viável, mas tira os logs do GitHub, onde o Actions já documenta a automação publicamente. Consequência: elimina servidor intermediário e superfície de credenciais fora do GitHub, e o log do run vira evidência pública do case.

## D2 — Tags como rotas de distribuição (não config separada)

Era preciso declarar, por post, para onde ele viaja. A decisão foi reusar o campo `tags` como vocabulário de distribuição. Alternativas: booleano por rede (`distribuirNoLinkedin?: boolean`) cria um campo novo por rede e não escala; arquivo de config separado separa a intenção do post, criando dois arquivos a editar onde bastaria um e abrindo brecha de esquecimento. Consequência: o autor já edita tags no Keystatic, então há zero fricção e a decisão de distribuição fica visível junto do conteúdo. Risco de colisão entre tema e rede mitigado pelo vocabulário pequeno e reservado.

## D3 — Post de texto no LinkedIn primeiro (não artigo long-form)

A API aceita post curto (`commentary`) e artigo long-form. A Fase 1 publica `commentary` (texto). Artigo long-form expõe mais, porém exige endpoint e formato próprios, aprovação de HTML e mais superfície de falha. Consequência: caminho mínimo para validar a cadeia inteira (gatilho, varredura, conversão, OAuth, publicação, log) sem misturar complexidade de formatação. Long-form fica adiado.

## D4 — Deploy concluído como gatilho

Alternativas eram polling do repositório ou webhook do Keystatic. O workflow dispara com `workflow_run` do deploy da `main` concluído com sucesso e com `workflow_dispatch` manual. Keystatic é local-first e não emite evento para fora, e polling retardaria o que o Git já entrega no instante do push. Consequência: a distribuição só começa quando o post já está no ar; o merge na `main` continua sendo o evento de publicação do site, mas a rede não é disparada em paralelo.

## D5 — Access token de 60 dias no MVP, refresh só com MDP

Era preciso decidir como o pipeline se autentica sem servidor persistente. A decisão é guardar um access token de 60 dias nos GitHub Secrets e renová-lo manualmente (fluxo 3-legged rodado uma vez, token colado no secret), com o workflow falhando de forma explícita quando o token expira. Alternativas: refresh token programático é exclusivo de parceiros aprovados no Marketing Developer Platform (MDP), fora do alcance de um app self-serve; um proxy OAuth no servidor pessoal reintroduz o servidor always-on que D1 eliminou; renovar a cada run seria impossível sem refresh. Consequência: um lembrete operacional a cada ~60 dias (registrado no README), custo aceitável para um pipeline de um autor; se o app for aprovado no MDP depois, o adaptador passa a usar refresh token sem mudar o contrato nem o workflow.
