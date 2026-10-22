# Plano de ação: QoL, desempenho, offline e temas

Revisão de 22/10/2026 sobre o estado local do projeto, incluindo alterações ainda não commitadas. O diagnóstico original está preservado abaixo; a execução autorizada posteriormente está registrada na seção seguinte.

## Execução iniciada em 22/10/2026

Após a revisão, o usuário autorizou a implementação e pediu para **adiar o offline**. A5 e A14 ficam fora da rodada atual, assim como nova infraestrutura de sincronização offline.

Primeira entrega implementada:

- A1: TTL aplicado em Agenda/Semestres, notificação e revalidação da tela ativa após invalidação, snapshots estáveis e proteção da limpeza quando o armazenamento falha. Comparações incompletas da agenda/lista de tarefas foram removidas.
- A2: ações de aula aguardam a API e propagam erros; cancelamento com reembolso falho informa resultado parcial. Exclusão de tarefa rejeitada faz rollback local e mantém o painel aberto com erro.
- A3: Avaliações diferencia erro de ausência, preserva cache válido, permite retry e ignora respostas de semestres anteriores.
- A4 (frontend): `limit`/`offset`, botão para carregar mais tarefas, preservação das páginas carregadas na revalidação e aviso de que resumo/busca/filtros consideram os dados carregados. Otimização da paginação/score no servidor continua pendente.
- A6/A7 (primeira fatia): seletor de disciplina Base UI com teclado e rótulo associado; navegação e ações de aula usam tokens semânticos; novos tokens de sucesso/aviso; cor do navegador acompanha o modo efetivo. A base continua preparada para futuras paletas sem catálogo novo.
- A16 (parcial): cache persistente de módulos habilitado no Vitest para evitar a falha de carga temporária observada no ambiente. Lint e CI frontend continuam pendentes.

Verificação final desta entrega:

- `npm test -- --maxWorkers=2`: **15 arquivos, 54 testes passaram**. Inclui regressões de respostas atrasadas, ações pendentes/rejeitadas, reembolso parcial, invalidação, TTL, paginação e teclado/temas.
- `tsc --noEmit --incremental false`: passou; build também executou a checagem TypeScript.
- `npm run build -- --webpack`: passou e gerou as rotas.
- Revisão independente encontrou concorrência entre revalidação e carregamento de página; reproduzida por teste e corrigida antes da verificação final.
- Sem validação visual em aparelhos reais. O build padrão com Turbopack e o script legado de lint não foram corrigidos nesta rodada. Nenhuma dependência foi adicionada.

As seções seguintes preservam o diagnóstico e o planejamento original. As falhas de ferramentas descritas ao fim pertencem à auditoria inicial.

### Complemento: testes integrados no navegador

Em 22/10/2026 foram executados os fluxos reais e a limpeza dos dados temporários, conforme [relatório de testes](relatorio-testes-2026-10-22.md). Foram corrigidas mensagens técnicas em falhas não JSON e a indicação de cancelamento perdida no card diário após revalidação. A suíte passou a **58 testes em 15 arquivos**, com TypeScript e build webpack aprovados. Offline permanece adiado.

## Direção recomendada

Priorizar confiança nos dados, leitura offline e continuidade do uso. A arquitetura atual comporta essa evolução sem reescrita. Mudanças visuais devem preparar o suporte a novos temas, aproveitando as variáveis CSS e componentes existentes.

Há dois sentidos de responsividade neste plano: adaptação a telas/teclado e resposta rápida aos comandos. Ambos precisam de validação própria.

## O que já existe e deve ser preservado

- Next.js/React, FastAPI/PostgreSQL, testes de frontend e backend.
- Cache em memória e localStorage; semestres já têm deduplicação de requisições em andamento.
- Manifest e service worker; são uma base de PWA, mas não comprovam funcionamento offline.
- Navegação mobile, safe areas, gavetas Base UI, tratamento de teclado pela Visual Viewport API, controles ampliados e movimento reduzido.
- Tema claro/escuro/sistema, preferência persistida e aplicação inicial antes da hidratação.
- Grupos de tarefas atrasadas/na data/amanhã, indicação da próxima aula, filtro de tarefas sem prazo e rollback de conclusão de tarefa.
- Consulta bulk de menções e carregamento de avaliações por `selectinload` na agenda: evitar recomendações genéricas de corrigir N+1 onde a base já o evita.

O mapa anterior em `mapa-melhorias-pwa.md` é histórico. Várias propostas visuais já aparecem implementadas no código atual. Usar esta revisão para priorizar as lacunas restantes.

## Evidências principais

1. **Cache sem política de atualização efetiva.** `frontend/lib/api-cache.ts` declara TTL e timestamps, mas não verifica a idade na leitura. Em `frontend/app/agenda/page.tsx`, `fetchAgenda` retorna antes da rede se encontrar um resumo cacheado. Isso reduz espera, mas pode manter informação antiga indefinidamente. `fetchSemestersCached` também retorna cache não vazio sem verificar idade.
2. **Invalidação não atualiza a tela.** `clearCache` não notifica assinantes. O FAB global limpa as chaves, mas é montado pela navegação sem `onTaskCreated`; estados locais da agenda também podem continuar sobrepondo o cache. É necessário atualizar/refazer a consulta ativa, além de notificar a remoção.
3. **Offline incompleto.** `frontend/public/sw.js` pré-carrega HTML e ícones, mas não inclui `/tarefas`, `/semestres` ou bundles Next. O handler de fetch não grava scripts/styles recebidos online. Usa rede primeiro, cache fixo `v1`, ativação imediata e limpeza de todos os caches de outros nomes na origem. Reabertura sem rede e atualização entre builds precisam de um contrato explícito.
4. **Feedback de aula pode antecipar sucesso.** `class-bottom-sheet.tsx` marca sucesso antes de aguardar o callback; há falhas absorvidas pelos handlers em Agenda/Horários. `priority-dashboard.tsx` remove tarefa antes da resposta e tenta recuperá-la buscando de novo; sem rede, essa recuperação pode falhar também.
5. **Avaliações mistura erro com ausência e permite resposta atrasada.** `loadDisciplinesAndResumos` converte falha HTTP/bulk em listas vazias e não verifica se o semestre da resposta ainda é o selecionado.
6. **Paginação desalinhada.** O backend limita tarefas a 100 por padrão, mas `fetchTarefasApi` não expõe `limit`/`offset` nem percorre páginas. A tela de tarefas pode apresentar apenas um subconjunto sem indicar isso. A agenda combina esse subconjunto com seu resumo, portanto o efeito não é idêntico nas duas telas. No servidor, a listagem carrega todos os registros filtrados, calcula os scores e ordena antes de aplicar o corte em Python.
7. **Trabalho redundante no caminho da agenda.** O carregamento sem cache consulta resumo e tarefas, depois cancelamentos. O resumo já contém aulas semanais; as necessidades extras devem ser consolidadas ou buscadas em paralelo quando independentes. A mesma lista de tarefas é persistida dentro de sete resumos diários. Essas gravações síncronas amplificam custo e uso de localStorage conforme o volume cresce; o impacto em milissegundos ainda não foi medido.
8. **Temas ainda têm exceções.** `globals.css` já oferece tokens, mas navegação e estados de aula usam cores fixas; o manifest tem cores escuras fixas. `theme-color` do layout acompanha a preferência do sistema, que pode divergir da escolha manual. `docs/design_system.md` ainda descreve uma direção centrada em dark mode e precisa ser alinhado à implementação.
9. **Acessibilidade localizada.** O seletor de disciplina em `task-dialog.tsx` usa `ui/select.tsx`, cujas opções são `div` clicáveis, sem navegação por teclado/semântica de seleção. Priorizar select nativo ou Base UI instalada. O diálogo artesanal antigo não aparece em uso nos fluxos revisados; substituí-lo não tem o mesmo retorno de corrigir o seletor ativo.
10. **Continuidade de contexto.** Filtros de tarefas e data/aba da agenda vivem em estado local. Não há contrato de preservação por URL ou restauração ao voltar. Há timer na agenda diária, mas não um tratamento central de reconexão, retorno do background e virada do dia. Comparadores manuais também ignoram campos: a agenda compara IDs/status/score, podendo preservar dados locais antigos após alterações de título ou sala.

Os itens acima são identificáveis no código. Somente os comportamentos indicados na seção de verificação foram reproduzidos nesta revisão; não são resultados de teste em aparelhos.

## Mapa de impacto × esforço

Impacto: **5** essencial para uso confiável; **4** melhoria frequente; **3** conveniência. Esforço estimado para uma pessoa familiarizada com o projeto, incluindo testes pertinentes: **P** até 1 dia, **M** 2–4 dias, **G** 5–8 dias, **GG** mais de 8 dias. São faixas preliminares, não compromissos de entrega. Itens relacionados compartilham trabalho; não somar a tabela como orçamento fechado.

| ID | Melhoria | Impacto | Esforço | Prioridade / dependência |
| --- | --- | --- | --- | --- |
| A1 | Cache com revalidação, invalidação ativa e atualização entre telas | 5 | M | P1 — base para offline |
| A2 | Ações com pendência, erro visível e rollback local | 5 | M | P1 — antes de escrita offline |
| A3 | Avaliações: erro distinto de vazio e proteção contra respostas atrasadas | 4 | P–M | P1 — ganho localizado |
| A4 | Corrigir consumo da paginação e explicitar carregamento parcial | 5 | M | P1 — antes de otimizar grandes listas |
| A5 | PWA de leitura offline e atualização segura entre versões | 5 | G | P1 — depende de A1/A2 |
| A6 | Completar tokens semânticos e contrato de temas | 4 | M | P1 — antes de mudanças visuais |
| A7 | Seletor acessível e validação de toque/teclado/zoom | 4 | P–M | P1 — reutilizar controles existentes |
| A8 | Reduzir requisições, payloads duplicados e gravações de cache | 4 | M | P2 — medir antes/depois; junto de A1 |
| A9 | Preservar filtros, data, aba e posição ao navegar/voltar | 4 | M | P2 — QoL diário |
| A10 | Rascunhos locais e ações rápidas de prazo | 4 | M | P2 — após A1/A6; começar por rascunhos |
| A11 | Atualizar Hoje ao retornar/virar o dia e sincronizar abas | 4 | M | P2 — depende de A1 |
| A12 | Medir e reduzir JS inicial/renderização de listas | 3–4 | P para medir; M para corrigir | P2 — implementar só gargalos comprovados |
| A13 | Faltas/cancelamentos atômicos e idempotentes no backend | 5 | G | P1 técnico — obrigatório antes de A14 para aulas |
| A14 | Fila persistente de alterações offline com conflitos e retry | 5 | GG | P3 — evolução após leitura offline estável |
| A15 | Exportar agenda `.ics` e fluxo de instalação contextual | 3 | M | P3 — validar demanda |
| A16 | Ajustar lint, estabilizar testes e adicionar CI frontend | 4 | P–M | P1 técnico — sustenta as entregas |

Maior retorno inicial: **A1, A2, A3, A4 e A7**. Offline exige uma fatia maior, mas resolve uma necessidade central. A6 é requisito transversal de qualquer mudança visual, não um redesenho separado. A13 deve anteceder a sincronização offline de faltas, mesmo sendo mais caro.

## Plano de execução

### Etapa 0 — Baseline e critérios (1–2 dias)

- Reproduzir falhas das ferramentas em ambiente de desenvolvimento/CI; corrigir `next lint` e estabelecer comandos funcionais de tipos, testes e build.
- Registrar produção em celular intermediário: abertura fria/quente, retorno à agenda, troca de dia, conclusão de tarefa e formulário com teclado.
- Medir requisições, bytes, gravações locais e tempo de interação com 20, 100 e 500 tarefas. Usar dados sintéticos isolados, sem escrever sobre dados pessoais.
- Definir perfis de rede e dispositivos para comparar as próximas entregas.

**Saída:** baseline reproduzível e verificações executáveis. Não considerar os erros atuais de ferramenta como prova de lentidão ou defeito visual.

### Etapa 1 — Uso confiável e base de temas (4–7 dias)

Entregar A1–A4, A6–A7 em pequenas mudanças revisáveis; A16 acompanha esta etapa.

- Mostrar o último dado conhecido imediatamente, revalidar quando necessário e distinguir atualização, erro e dado antigo. Idade do cache orienta revalidação; não deve apagar a única cópia útil offline.
- Invalidar por recurso afetado e refazer a consulta ativa; preservar referências estáveis no store. Atualizar também os estados locais que sobrepõem o cache. Remover comparações incompletas ou torná-las corretas sem criar uma segunda camada de estado desnecessária.
- Aguardar confirmação das mutações, bloquear acionamento concorrente e desfazer alteração otimista com snapshot local quando houver rejeição.
- Em Avaliações, proteger troca rápida de semestre e manter dados válidos quando uma atualização falhar.
- Alinhar listagem e filtros à paginação da API. Não buscar todas as tarefas ilimitadamente como solução permanente. Não aplicar paginação SQL antes de definir como preservar a ordem global pelo score.
- Completar o contrato de tokens e corrigir o seletor de disciplina reutilizando recursos existentes.

**Aceite:** criar pelo FAB aparece sem reload; editar título/sala aparece após atualização; falha de exclusão restaura a tarefa sem nova rede; trocar A→B não exibe resposta atrasada de A; mais de 100 tarefas não somem silenciosamente; fluxo de criação funciona por teclado.

### Etapa 2 — Consulta offline utilizável (5–8 dias)

Entregar A5 e a parte de A8 ligada ao cache.

- Cachear o shell e assets correspondentes ao build, cobrindo as rotas principais e respeitando a diferença entre navegação/documento, recursos estáticos e dados da API.
- Garantir leitura de agenda, horários, tarefas e avaliações efetivamente sincronizados; dizer quando uma data ou detalhe nunca foi salvo. Não representar falta de cache como lista vazia.
- Exibir “Offline”, horário da última sincronização e recuperação/revalidação na reconexão. A disponibilidade real da API importa além de `navigator.onLine`.
- Sem fila de escrita nesta etapa: comunicar indisponibilidade de salvar no servidor e preservar o formulário/rascunho. Não anunciar sucesso de persistência remota.
- Versionar/limitar limpeza aos caches do app e aplicar atualização em momento seguro, preservando formulários abertos. Tratar falha/quota de armazenamento.
- Evitar cópias repetidas das mesmas tarefas por dia; manter a estrutura mínima que suporte leitura offline consistente.

**Aceite:** visitar online, fechar, cortar rede, reabrir e navegar nas rotas previstas; título, horário/sala e tarefas continuam legíveis e interativos. Rotas/dados não disponíveis recebem explicação. Publicar build B após A não mistura assets nem descarta edição. Validar Next em produção, incluindo navegação client-side e links diretos.

### Etapa 3 — Menos atrito e melhor resposta (4–7 dias)

Entregar A8–A12 conforme baseline e executar A13 antes da sincronização de aulas.

- Preservar filtros/data/aba na URL quando fizer sentido; restaurar posição de lista e retorno de detalhes.
- Salvar rascunho de tarefa localmente e recuperá-lo após fechamento/reabertura. Avaliar ações “Hoje”, “Amanhã” e “Sem prazo” reutilizando o fluxo de atualização.
- Revalidar ao voltar para o app, respeitando intervalo e deduplicação; acompanhar a virada do dia sem sobrescrever data escolhida manualmente.
- Reduzir dependências sequenciais independentes da agenda e avaliar carregar formulários pesados somente ao abrir. Aplicar virtualização/memoização ou reduzir blur somente se profiling justificar.
- Medir a listagem de tarefas no backend: ela já possui índices em campos relevantes; otimizar consultas/score/ordenação conforme plano e dados reais, preservando priorização e desempate estável.
- Mover registro de falta para operação atômica no servidor, com identidade de ocorrência e proteção contra repetição. Cancelamento/estorno devem manter consistência transacional.

**Aceite:** navegar e voltar mantém contexto; retorno após meia-noite atualiza Hoje; rascunho sobrevive à reabertura; mesmas condições do baseline demonstram o ganho. Duas abas e retries não duplicam faltas.

### Etapa 4 — Edição offline e integrações (estimativa após etapa 2)

- Começar A14 com tarefas: comandos persistentes, ID de operação, estados pendente/sincronizado/falhou, retry controlado e política de conflito por versão.
- Persistir fila de escrita em IndexedDB se essa evolução for aprovada; não introduzir banco local ou biblioteca nova apenas para preferências/pequenos rascunhos.
- Sincronizar ao abrir/retomar o app e reconectar; execução em background pode complementar, sem ser requisito para funcionar.
- Só incluir faltas e cancelamentos após A13. Não confiar exclusivamente em trava no localStorage ou no horário do dispositivo.
- Avaliar `.ics`/instalação após a confiabilidade. Notificações exigem trabalho adicional: o worker atual contém tarefa de exemplo, não um fluxo Web Push completo.

**Aceite:** criar/editar/concluir sem rede, fechar/reabrir e sincronizar uma única vez; detectar conflito com alteração em outro dispositivo e oferecer resolução compreensível.

## Requisito transversal: suporte a temas futuros

**Diretriz do usuário:** toda mudança visual deve considerar e preparar suporte a temas futuros.

1. **Reutilizar e completar tokens.** Manter as variáveis existentes de fundo, superfície, texto, borda e foco; adicionar papéis de sucesso, aviso, seleção, urgência e contextos. Componentes usam papéis semânticos, não cores de uma paleta específica. Criar tokens exclusivos de componente apenas quando houver necessidade real.
2. **Separar modo e paleta.** Claro/escuro/sistema é a preferência de luminosidade. Um futuro tema visual é outra escolha. Prever composição simples, como um identificador de paleta no elemento raiz e variantes de modo; nesta etapa basta preparar o contrato, sem criar catálogo ou editor de temas.
3. **Centralizar valores e estados.** Paletas ficam em definições CSS; superfícies, hover, pressed, disabled, erros e foco devem variar juntos. Evitar novos hex e classes de cor fixa espalhados nas telas alteradas. Manter persistência e aplicação inicial sem flash, inclusive offline e com armazenamento indisponível.
4. **Distinguir cor de disciplina de cor da interface.** A cor escolhida pelo usuário continua como dado da disciplina; não deve comandar texto essencial sobre qualquer fundo. Usá-la como acento e manter rótulos/ícones redundantes. Contraste depende da combinação final de texto e superfície.
5. **Incluir o shell do navegador/PWA.** Alinhar `color-scheme`, `theme-color` e fallback do manifest com o modo efetivo, considerando diferenças entre navegadores. A preferência manual não pode ser ignorada em favor da preferência do sistema.
6. **Atualizar a documentação vigente.** Ajustar `docs/design_system.md` no trabalho de implementação para refletir a base multitema e o contrato real, sem manter descrições conflitantes.

**Aceite para mudanças visuais:** claro/escuro/sistema verificados em listas, formulários e estados de erro/foco; troca sem perda de dados e sem flash observável; cores essenciais vêm de tokens; uma paleta alternativa de teste pode ser aplicada sem editar JSX de cada tela. Essa paleta é prova de extensibilidade, não uma nova funcionalidade de produto obrigatória.

## Indicadores de resultado

- **Confiabilidade:** nenhuma ação apresenta sucesso antes da confirmação; nenhum erro de consulta é mostrado apenas como ausência; criação pelo FAB aparece na tela ativa.
- **Offline:** reabertura das rotas acordadas funciona com assets/dados já sincronizados; ausência de dados e pendências ficam explícitas; atualização entre builds não quebra a sessão.
- **Desempenho:** registrar tempo de abertura, resposta ao toque, bytes e número de consultas antes/depois. Como referência inicial, mirar LCP ≤2,5 s, INP ≤200 ms e CLS ≤0,1, com avaliação de campo no percentil 75 quando houver amostra. Esses limites não são medições atuais do projeto.
- **Responsividade visual:** validar 320/360/390/768/1280 px, retrato/paisagem, zoom 200%, textos longos e teclado virtual; botão salvar, foco e navegação permanecem acessíveis.
- **Temas:** superfícies e estados cobertos por tokens; nova paleta de teste aplicada sem alterações em componentes; contraste medido nos modos suportados.

Referências técnicas: [cache e offline em PWA — MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching), [service workers — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers), [limites de Core Web Vitals — Google](https://web.dev/articles/defining-core-web-vitals-thresholds).

## Verificações executadas e limites

- `tsc --noEmit --incremental false`: passou.
- `npm run lint`: falhou; o script chama `next lint`, interpretado como diretório `frontend/lint` pela instalação atual.
- `npm test`: 2 arquivos passaram, 6 testes passaram; 7 suítes falharam no carregamento com `ENOENT` de arquivos temporários. Repetição sem paralelismo também falhou na carga (1 arquivo/3 testes passaram, 8 suítes falharam). Não é evidência de que os testes funcionais dessas suítes passaram ou falharam em suas asserções; investigar ambiente/transformação antes de atribuir causa ao produto.
- `npm run build`: falhou no Turbopack ao iniciar/conectar subprocesso de transformação de CSS. `npm run build -- --webpack`: passou e gerou as rotas. O fallback confirma compilação com webpack, não resolve nem explica completamente a falha do Turbopack.
- Probes isolados em Node/VM, com mocks de navegador: o SW fez zero gravações ao receber um script online e retornou ausência de resposta ao solicitar esse script offline; `/tarefas` e `/semestres` não estavam no precache. O cache retornou dado com 24 horas de idade e notificou zero assinantes após limpeza. São verificações de lógica, não testes end-to-end da PWA.
- Leitura do frontend, contratos, serviços e listagem do backend, infraestrutura e workflows. Testes do backend não executados nesta revisão.
- Sem Lighthouse, profiling de aparelho, teste visual em navegador, teste real de atualização/offline ou validação em iOS/Android. Não há números medidos de latência, FPS, contraste ou bundle para alegar ganho percentual.
- Nenhuma funcionalidade foi implementada nesta revisão; foi acrescentado apenas este plano. As alterações locais pré-existentes foram preservadas.
