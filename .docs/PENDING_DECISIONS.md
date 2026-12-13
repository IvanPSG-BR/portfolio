# Decisões Pendentes

## Falha do push e do PR do índice

**Problema.** Depois de publicar no LinkedIn, o job `index-pr` cria um branch do bot, faz `git push` e abre um PR para atualizar `src/content/blog/.content-delivery.json`. Essa etapa pode falhar de três formas principais: a configuração do repositório pode impedir o GitHub Actions de criar PRs, um ruleset pode bloquear o push do bot mesmo em branch novo, ou a chamada pode falhar transitoriamente. Como a publicação já aconteceu, a falha deixa o índice defasado na `main`, e o próximo deploy relê o estado antigo e republica o mesmo post. O artifact `content-delivery-index` permite recuperação manual, mas não existe retentativa automática nem garantia de que alguém veja o problema antes da próxima publicação.

**Soluções possíveis.** (A) Manter o fluxo atual e documentar um runbook de recuperação pelo artifact, aceitando a intervenção manual. (B) Trocar o `GITHUB_TOKEN` por um GitHub App ou PAT com permissões explícitas de `contents: write` e `pull-requests: write`, incluindo exceção no ruleset quando houver bloqueio de push. (C) Adicionar retentativa com backoff nas chamadas de push e criação do PR, cobrindo falhas transitórias. (D) Eliminar a dependência do PR escrevendo o índice em um branch de estado lido pelo delivery, solução que também aparece na decisão de atomicidade abaixo.

**Recomendação (IA).** Curto prazo, combinar B e C e manter A como plano de recuperação. B resolve a causa determinística mais provável, que é a dependência de uma configuração externa ao código; C cobre a falha transitória sem intervenção; A cobre o caso restante de ruleset que nem um token consiga contornar. Não recomendo apenas A porque a falha deixa o estado defasado sem sinalizar isso de forma específica, e a próxima publicação duplica o post. A opção D é estrutural e deve ser decidida junto com o item de atomicidade, não isoladamente.

## Atomicidade entre publicação e índice

**Problema.** O LinkedIn não oferece chave de idempotência, então a única proteção contra republicar é o índice estar atualizado na `main` antes do próximo publish. Existem janelas em que a publicação ocorre e o índice não chega à `main`: o runner morre antes de gravar o arquivo, o push ou o PR do índice falha, ou um novo deploy acontece antes do merge do PR. Em qualquer uma delas o próximo run lê o índice antigo e repete a publicação; o artifact com `always()` permite recuperação manual, mas não impede a duplicata.

**Soluções possíveis.** (A) Manter o aviso no corpo do PR para mergear antes do próximo deploy, com custo zero e dependência de disciplina humana. (B) Fazer merge union no job `index-pr`, lendo o artifact e os branches/PRs abertos e unindo as entradas por slug e rede antes de commitar, para não apagar estado ainda não mergeado. (C) Mover o índice para um branch de estado (`content-delivery-state`) lido e escrito pelo delivery, com PR periódico apenas para versionar na `main`, eliminando a janela do merge. (D) Usar um store externo, como Cloudflare KV, D1 ou uma variável do GitHub, ganhando idempotência forte mas perdendo auditoria no Git e adicionando infraestrutura. (E) Delegar a idempotência ao LinkedIn, que não oferece chave oficial e não permite detecção confiável de duplicidade.

**Recomendação (IA).** Curto prazo, A e B; médio prazo, C se o volume de publicações justificar. A é barata e explícita; B reduz a perda de estado quando dois runs se cruzam; C é a única que remove a janela do merge, mas muda a arquitetura do índice e exige proteção própria no branch de estado. Não recomendo D agora porque troca auditoria e simplicidade por infraestrutura sem necessidade comprovada, e E está descartada por falta de suporte oficial.

## Testes do orquestrador

**Problema.** `run()` concentra leitura de ambiente, índice, posts, health, publish e escrita do índice. Os testes atuais cobrem conversão e persistência, mas não o fluxo que decide o que publicar; regressões no gate, no filtro de pendentes, no dry-run, na falha parcial de escrita ou no resumo passam despercebidas.

**Soluções possíveis.** (A) Extrair as dependências de `run()` e testar o orquestrador com adaptador, índice e relógio falsos, sem rede e sem `Deno.env` global. (B) Testar apenas as funções puras e validar o restante com dry-run manual. (C) Fazer um teste de integração contra o mock HTTP do LinkedIn sem refatorar a orquestração.

**Recomendação (IA).** A. O custo é baixo, não exige token nem rede e cobre justamente os pontos que já motivaram decisões delicadas, como o filtro de pendentes, a idempotência e a falha depois do publish. B deixa o caminho mais arriscado sem teste; C valida o adaptador, mas não a ordem das decisões. A cobertura mínima deve incluir nada a fazer, gate, post já distribuído, dry-run, publicação com sucesso, erro terminal, falha ao gravar o índice e resumo final.
