# Teste integrado no navegador — 22/10/2026

Ambiente local: Next.js em desenvolvimento com webpack, API FastAPI em Docker, PostgreSQL e Redis locais. Navegador integrado do Codex, com largura padrão e emulação de 390 × 844 px. Não equivale a teste em aparelho físico.

## Resultados observados

| Fluxo | Evidência / resultado |
| --- | --- |
| Criar pelo FAB | Tarefa temporária apareceu na agenda sem recarregar. |
| Editar título e prazo | Novo título apareceu imediatamente; prazo alterado por teclado nativo passou de amanhã para hoje. |
| Concluir e reabrir | Checkbox, contador, score e ações do painel acompanharam o status. |
| Busca e contexto | A busca pelo prefixo de teste combinou com o filtro Pessoal. |
| Paginação real | Com 101 tarefas adicionais de teste, busca mostrou 91 delas na primeira página e as 101 após “Carregar mais”; não houve truncamento silencioso. |
| Seletor de disciplina | Setas abriram/moveram foco, Enter selecionou pelo nome e Escape fechou o formulário. Nenhum vínculo foi salvo em disciplina existente. |
| Claro / escuro / sistema | Classes e cor do navegador corresponderam à seleção; escuro permaneceu após reload. Sistema foi restaurado ao final. |
| Layout mobile | Em 390 px, largura do documento de 375 px: sem transbordamento horizontal. Navegação inferior, filtros e painel ficaram acessíveis no cenário observado. |
| Exclusão com API parada | Item voltou à lista por rollback local; painel permaneceu aberto com erro. |
| Criação com API parada | Formulário preservou o título digitado. Mensagem técnica encontrada e corrigida; repetição exibiu “Erro ao criar tarefa.” |
| Avaliações com API parada | Aviso explícito e últimos dados preservados. Ao restaurar a API, “Tentar novamente” recuperou a consulta. |
| Troca rápida de semestre | Seleção final e disciplinas exibidas corresponderam ao último semestre escolhido. Teste real sem atraso artificial; a corrida com respostas controladas é coberta pela suíte. |
| Falta em disciplina temporária | Contagem restante passou de 3 para 2 somente após confirmação. |
| Cancelar com falta registrada | Aula ficou cancelada e a falta foi devolvida; restantes voltaram a 3. |
| Restaurar aula | Painel voltou às ações normais; API confirmou zero faltas e zero cancelamentos. |
| Cancelar na agenda diária | Encontrada perda da indicação após revalidação. Corrigida a combinação do resumo com os cancelamentos, incluindo cache diário/semanal. Repetição manteve “Cancelada”, inclusive após reload. |
| Exclusão com API disponível | Tarefa temporária foi excluída pela interface e saiu da lista. |

## Correções motivadas pelo teste

1. `frontend/lib/tasks-api.ts`: respostas de erro em texto/HTML não provocam mais mensagem de parsing JSON na criação/edição. Dois testes reproduziram a falha antes da correção e passaram depois.
2. `frontend/app/agenda/page.tsx`: cancelamentos são combinados com as aulas diárias e semanais antes de persistir o resumo. Falha na consulta de cancelamentos preserva o estado anterior e informa erro. Dois testes adicionais reproduziram as falhas antes das correções.

Não foi adicionada infraestrutura offline nem biblioteca nova nesta rodada.

## Verificação e limpeza

- `npm test -- --maxWorkers=2`: **15 arquivos, 58 testes passaram**.
- `tsc --noEmit --incremental false`: passou.
- `git diff --check`: passou, com avisos de conversão LF/CRLF do Git.
- `npm run build -- --webpack`: passou fora do sandbox. A primeira tentativa compilou e verificou tipos, mas teve `EPERM` ao gerar arquivos em `.next`; a repetição com acesso normal concluiu todas as rotas.
- API retomada após cada interrupção; `/health` respondeu `ok` ao final da limpeza.
- Removidos 101 registros de paginação, uma tarefa criada pela interface e uma disciplina temporária. Consulta final encontrou **zero tarefas e zero disciplinas do teste**. Registros preexistentes não foram editados.
- Tema original Sistema restaurado; emulação de viewport removida; página deixada na Agenda.

## Limites

Não medidos: FPS, Core Web Vitals, rede móvel real, leitor de tela ou teclado virtual de iOS/Android. Não testados: offline, notificações, conflitos simultâneos entre dispositivos e transação atômica de falta/cancelamento. A validação mobile foi emulada.

Foram salvas capturas da tela de tarefas em claro/escuro e do formulário com erro recuperável na pasta de artefatos de visualização deste chat. As capturas mostram registros descartáveis durante a execução, antes da limpeza.

## Revisão final para envio à Vercel

- `npm run build` com **Turbopack**, fora do sandbox: passou, incluindo TypeScript e geração das rotas. A falha anterior de build não se repetiu com acesso normal ao filesystem.
- Frontend: 58 testes passaram novamente em 15 arquivos.
- Backend: 46 testes passaram, com `DATABASE_URL` explicitamente apontando ao PostgreSQL local; as fixtures utilizam o banco com sufixo `_test`.
- `ruff check .` no backend: passou.
- Corrigida divergência do `package-lock.json` nas dependências de teste. Testing Library 16.3.3, jsdom 30.0.1 e Vitest 5.0.0 foram fixados nas versões já utilizadas, com especificadores correspondentes no lockfile pnpm. Nenhuma versão de dependência direta de produção foi alterada no lockfile npm em relação ao HEAD.
- `npm ci --dry-run --ignore-scripts --no-audit --no-fund --offline`: passou; validação em dry-run, sem reinstalação limpa de dependências. jsdom avisa que o Node local 24.14.0 fica abaixo do requisito declarado (`^22.22.2 || ^24.15.0 || >=26.0.0`); na hospedagem usar uma versão atual de Node 24.x. Os testes locais passaram apesar desse aviso.
- Configuração externa não acessada: conferir Root Directory `frontend` e `NEXT_PUBLIC_API_URL` com URL HTTPS da API publicada, no ambiente de deploy correto. Sem essa variável, o cliente usa `/api/v1`; o rewrite local existe somente em development. A variável pública é incorporada durante o build.
- `npm run lint` ainda chama o comando legado `next lint`; não é uma verificação válida e não foi considerado aprovado. O build padrão não depende desse script.
- Incluir os arquivos novos de componentes/testes/configuração e ambos os lockfiles no envio. O cache `tsconfig.tsbuildinfo` foi retirado do versionamento e mantido localmente; novos caches desse tipo são ignorados.

Conclusão: código apto para envio e teste em preview, condicionado à configuração externa da hospedagem/API. Após a revisão, o usuário solicitou commits locais por assunto e a branch foi renomeada para `feature/qol-responsividade`. Nenhum push ou deploy foi realizado.

## Complemento antes do merge do PR #12

- Após corrigir a invalidação do resumo da Agenda nas alterações de disciplinas e exibir os selos de contexto/disciplina diretamente na lista, a suíte passou a ter **16 arquivos e 66 testes aprovados**. As contagens de 58 acima registram as rodadas anteriores.
- Os testes de tema já passavam no Vitest, mas o descritor original de `matchMedia` era não configurável e não gravável no JSDOM sem a instrumentação do runner. O setup agora declara ambas as opções explicitamente; a substituição foi confirmada no JSDOM e os 66 testes passaram novamente.
- A introdução do mapa visual foi atualizada para refletir a implementação e as validações já registradas. A validação em aparelhos físicos continua pendente.
