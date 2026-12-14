# Política de Commit

1. **NUNCA** executar `git push` sem permissão explícita do usuário, apenas
   `git commit -m`
2. **SEMPRE** perguntar no final da mensagem de uma implementação se o usuário
   quer A. Implementar mais algo; B. realizar o commit das alterações
3. **SEMPRE** verificar as mudanças através do git, começando pelo que estiver
   `staged` e depois checando o que ainda não está, sempre exluindo da mensagem
   de commit o que estiver no [gitignore](../.gitignore)

---

## Modelos de Mensagem

### Padrão (MVP)

Modelo

```
`MVPvX.X.X:` [resumo do conteúdo da alteração em 1 frase]

- [Funcionalidade/Alteração entregue 1]
- [Funcionalidade/Alteração entregue 2]
- [Funcionalidade/Alteração entregue 3]
```

Exemplo prático:

```
`MVPv1.0.1:` rebranding para ivanpsg.me e padronização de ambiente
- Renomeia identidade de `suporte.ivanpsg` para `ivanpsg.me` (NavBar, Footer, home e DESIGN.md)
- PRODUCT.md: domínio definido como `ivanpsg.me` e referência ao DESIGN.md
- NODE_ENV padronizado como `dev`/`prod` (`.env.example` e `astro.config.mjs`)
- AGENTS.md: skill `rtk` obrigatória e seção de referências
- Adiciona `.agents/COMMIT_POLICY.md` (política de commit)
```

### Escrita de Conteúdo

Modelo

```
`content-writing:` rascunho sobre [title]. Link: https://ivanpsg.me/blog/[slug]
```

Exemplo prático:

```
`content-writing:` rascunho sobre Gerenciamento de serviços em servidor Termux. Link: https://ivanpsg.me/blog/gerenciamento-de-servicos
```
