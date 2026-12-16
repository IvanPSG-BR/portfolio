# Histórico de Tarefas

Visualização das tarefas simples (usuário/agentes) e planos de implementação finalizados.

## Planos de Implementação

- [Distribuição de Posts](./01-post-delivery.md)
- [Lentes e Catálogo de Projetos](./02-lentes-e-catalogo-de-projetos.md)

## Tarefas Simples

- ~~[ ] Alterar cor do contorno dos cards no hover do mouse de verde para amarelo #1~~
  `Detalhes: tudo verde, nada destaca. Como amarelo já é botão do currículo no Hero e os cards servem como "botões", amarelo parece apropriado`
  `IGNORADO: viola "The One Action Rule" do DESIGN.md — âmbar = 1 CTA/viewport. Cards não são CTA. Teal no hover de card sinaliza interatividade funcional corretamente.`
- [x] Alterar botão de contatos que leva para o footer e não dá destaque algum
      para os contatos #2
      `Detalhes: O footer é pequeno (portanto a "seção" contatos é uma mínima parte da tela) e o texto dos links são cinza`
- [x] Consertar links para sites externos (e acesso ao PDF do currículo) abrirem
      na mesma página #3 `Detalhes: simplesmente não tem sentido em fator UX`
- [x] Substituir `ivanpsg.me` por tipografia forte (ou logotipo) de "IvanPSG" na
      header do site #4 `Detalhes: Identidade visual mais destacada`
- [x] Fazer a Navbar seguir rolagem da página #5
      `Detalhes: Melhoria na UX de navegação`
- [x] Melhorar visualização do botão `Contatos` da Navbar no mobile #6
      `Detalhes: Ele fica abaixo dos links da navegação e com o texto (Contatos) desalinhado`
- [x] Remover rota `/eventos` e integrar os eventos aos posts do Blog, com tag
      própria #7
      `Detalhes: Decisão de Negócio. Considerei pós análise que essa página específica é desnecessária`
- [x] Aumentar em 1 os serviços presentes no painel do Hero #8
      `Detalhes: Além de preferência, também serve para aumentar a altura do painel para ficar mais "visualmente equiparado" ao texto do Hero à esquerda`
- [x] Colocar status "Experimental/Operacional" dos serviços em `/homelab` em
      amarelo, ao invés de verde #10 `Detalhes: Dar maior destaque`
- [x] Substituir "Fixado" em amarelo no post principal do blog por um ícone de
      pino (também amarelo) #11
      `Detalhes: Aumentar simplicidade para melhorar clareza do usuário`
- [x] Aumentar tamanho do card fixado no blog para dar mais destaque #12
      `Detalhes: Apesar do pino, mantê-lo do mesmo tamanho dos outros ainda o faria parecer "só mais um" para um usuário desatento`
- [x] Remover origem do post do topo dos cards em `/blog` e, ao invés disso,
      fixar tag da origem (que já existe) sempre como primeira do card #13
      `Detalhes: Eliminação de redundância e aumento na simplicidade sem degradação de propósito do recurso`
- [x] Implementar possibilidade de escolher múltiplas (União) ou nenhuma tag
      (tag "Todos" deve ser removida) na página do blog #14
      `Detalhes: Melhoria na funcionalidade de busca por tags`
- [x] Avaliar possibilidade de deixar tags e título do card do post em `/blog`
      de cores diferentes (talvez título em branco) #15
      `Detalhes: Incômodo pessoal que, novamente, tem relação com "tudo em cor de destaque, nada destaca"`
- [X] Criar um `src/data.ts` para pôr os valores que atualmente se encontram como variáveis de ambiente secretas sem haver necessidade real. PS: lembrar de incluir o arquivo à [Licença de Conteúdo](LICENSE_CONTENT.md) #19
- [x] Redesenhar página `/server` e página dos serviços presentes nela #9
      `Detalhes: substituída por rotas de lente e catálogo de projetos (ADR 0002).`
- [x] Pensar no ícone favicon e implementá-lo #16
