# Minha Agenda — mapa de melhorias

Auditoria de 06/09/2026 · branch `codex/pwa-reimaginacao`.

O recorte dedicado à interface está em [Melhorias visuais](mapa-melhorias-visuais.md), organizado por tela e componentes.

Recomendação: evoluir a base existente. O shell mobile, o seletor de dias, o card de tarefa e a gaveta reutilizável já oferecem pontos de reutilização. O maior retorno está em corrigir a consistência dos dados e levar esse padrão às telas restantes.

Este documento é um backlog, não um registro de correções realizadas. A revisão atual foi feita pelo código do frontend e do service worker. Não inclui medição de FPS, contraste, auditoria do backend ou testes em aparelhos físicos. Não é uma certificação de acessibilidade ou funcionamento offline.

## Como ler

- **C — Código:** comportamento ou lacuna identificável na implementação. O impacto indicado deve orientar o teste de reprodução.
- **D — Design:** oportunidade proposta, a validar no uso.
- **V — Validação:** precisa de medição ou teste; não representa defeito comprovado.
- **P1:** primeira rodada, confiabilidade ou acesso a ações essenciais. **P2:** experiência e consistência. **P3:** evolução opcional.
- Esforço relativo: **S** localizado; **M** vários componentes; **L** integração ou infraestrutura. Não são estimativas de prazo.

## 1. Confiabilidade dos dados

| ID | Prioridade / esforço | Evidência e melhoria | Critério de aceite |
| --- | --- | --- | --- |
| 01 | P1 / S | **C:** `class-bottom-sheet.tsx`, handlers de falta/cancelamento/restauração, colocam o estado em sucesso antes de aguardar os callbacks. Exibir pendência, aguardar confirmação e apresentar erro recuperável. | API lenta não mostra sucesso antecipado; erro mantém a ação disponível; toque repetido não duplica a requisição. |
| 02 | P1 / M | **C:** os handlers de aula em `app/agenda/page.tsx` e `app/horarios/page.tsx` têm caminhos de falha silenciosa ou apenas `console.error`. Padronizar propagação de falha e feedback na gaveta. | Falhas HTTP e de conexão chegam ao usuário sem confirmar uma mudança inexistente. |
| 03 | P1 / M | **C:** `lib/api-cache.ts:70`, `clearCache`, remove registros sem notificar assinantes. O FAB cria tarefas e chama essa função. Definir atualização/refetch explícito após cada mutação; só notificar não garante buscar dados novos. | Criar, editar e excluir atualiza as telas afetadas sem recarregar manualmente. |
| 04 | P1 / M | **C:** `DEFAULT_TTL_MS` e os timestamps do cache existem, mas a leitura não verifica idade. Definir quando dados são antigos e quando revalidar, preservando leitura útil offline. | Cache antigo é identificado, revalidado online e mostrado com estado de desatualização offline. |
| 05 | P1 / S | **C:** `priority-dashboard.tsx`, `deleteTask`, remove a tarefa antes da API e tenta recuperar com outra busca no erro. Se a rede segue indisponível, não há rollback direto. Além disso, o erro é absorvido pelo callback. | Exclusão recusada restaura o item sem depender de uma segunda requisição e não fecha a gaveta como sucesso. |
| 06 | P1 / M | **C:** `app/avaliacoes/page.tsx` não protege a troca de semestre contra respostas fora de ordem. Aplicar proteção equivalente à agenda diária. | Trocar A → B rapidamente nunca exibe a resposta atrasada de A sob o filtro B. |
| 07 | P1 / S | **C:** em Avaliações, resposta HTTP inválida vira lista vazia e falha no resumo bulk vira `[]`. Separar erro, ausência real de avaliações e dados parciais. | Uma API indisponível não aparece como “nenhuma disciplina” ou “sem notas” sem explicação. |
| 08 | P1 / L | **C/V:** falta usa leitura e atualização de um total; cancelamento e estorno são requisições separadas; trava por aula fica em localStorage. Avaliar operação atômica e idempotência no backend, antes de alterar o contrato. | Repetição, duas abas/aparelhos e falha parcial não duplicam falta nem deixam cancelamento e total incoerentes. |
| 09 | P2 / M | **V:** revisar comparadores manuais de listas e snapshots de itens selecionados em Agenda/Tarefas. Eles precisam acompanhar todos os campos exibidos, não apenas identidade/status. | Alterar título, sala, prazo e faltas aparece tanto no card quanto na gaveta já aberta. |
| 10 | P2 / S | **C/V:** o cache tolera erro de leitura/escrita, mas a limpeza de localStorage não tem a mesma proteção. Revisar também fallbacks de `useCacheStore` e formato persistido. | Armazenamento bloqueado ou JSON antigo não quebra uma ação; snapshots permanecem estáveis quando não há mudança. |

## 2. Agenda diária e organização

| ID | Prioridade / esforço | Proposta | Critério de aceite |
| --- | --- | --- | --- |
| 11 | P2 / S | **C/D:** `today-agenda.tsx` reúne atrasadas, data selecionada e dia seguinte no mesmo conjunto. Separar “Atrasadas”, “Neste dia” e “Amanhã”, com ordenação explícita. | O usuário entende por que cada item aparece e identifica o que vence primeiro. |
| 12 | P2 / S | **D:** reduzir o peso visual das atrasadas com resumo expansível quando houver muitas. | Um acúmulo de pendências não esconde toda a programação do dia; a contagem continua visível. |
| 13 | P2 / S | **D:** dar destaque discreto à aula atual ou à próxima, com horário e sala; diminuir o peso das encerradas. | A próxima ação é identificável sem interpretar toda a lista. |
| 14 | P2 / S | **C/D:** tarefas sem data não entram no filtro diário. Criar acesso claro à caixa de entrada em Tarefas, sem obrigar essas tarefas a ocupar Hoje. | Uma tarefa criada sem prazo continua fácil de encontrar. |
| 15 | P2 / S | **D:** consolidar contadores: pendentes do dia, atrasadas e concluídas precisam corresponder às seções exibidas. | Números e rótulos não confundem “tarefas de hoje” com todo o conjunto visível. |
| 16 | P2 / M | **V:** testar meia-noite, retorno do background e mudança de fuso. Definir quando Hoje acompanha a data e quando preservar uma data escolhida manualmente. | Status do topo, seleção e conteúdo não discordam; a navegação manual não é sobrescrita. |

## 3. Navegação e migração das telas

| ID | Prioridade / esforço | Proposta | Critério de aceite |
| --- | --- | --- | --- |
| 17 | P2 / M | **D:** esclarecer a relação entre Agenda → Semana e Acadêmico → Horários. Reutilizar apresentação e ações quando representarem a mesma informação. | Há distinção compreensível entre programação de uma semana e grade recorrente, sem duas experiências concorrentes. |
| 18 | P2 / M | **D:** levar a neutralidade da tela Hoje para Tarefas: reduzir estatísticas dominantes, simplificar filtros e deixar a lista como foco. | Buscar, filtrar e concluir exigem pouco deslocamento do polegar; prioridade numérica tem explicação quando exibida. |
| 19 | P2 / M | **C/D:** Avaliações usa cards densos, texto de 10px, efeitos de hover e link de ação pequeno. Priorizar próxima avaliação, média/menção e acesso amplo a notas. | Ações funcionam por toque e a hierarquia diferencia resultado atual de avaliações futuras. |
| 20 | P2 / M | **D:** em Disciplinas, priorizar nome, horário/sala e situação das faltas; deslocar metadados administrativos para detalhes. | Informações diárias são escaneáveis e a edição permanece fácil de encontrar. |
| 21 | P2 / S | **D:** em Semestres, reforçar qual está ativo, quais foram encerrados e o efeito do filtro nas demais telas. | Semestre selecionado, título e dados sempre correspondem; “todos” é distinto de “atual”. |
| 22 | P1 / M | **C:** `discipline-modal.tsx`, `semester-modal.tsx` e formulários de avaliação ainda usam modais centrais. Migrar para `ui/bottom-sheet.tsx`, respeitando formulários longos e envio pendente. | Criação/edição mobile usa gaveta com foco, rolagem interna, arraste e botão de fechar; envio não perde dados ao fechar acidentalmente. |
| 23 | P2 / M | **V:** validar voltar do navegador/Android, links diretos e retorno entre abas com filtros/rolagem. | Voltar tem resultado previsível e não descarta contexto importante; fechar gaveta restaura foco. |

## 4. Acessibilidade e acabamento

| ID | Prioridade / esforço | Evidência e melhoria | Critério de aceite |
| --- | --- | --- | --- |
| 24 | P1 / M | **C:** `ui/select.tsx` usa `div` clicável para opções, sem interação de teclado e sem semântica de seleção. Preferir select nativo ou primitiva Base UI já instalada. | Seleção funciona por teclado e leitor de tela, com nome, valor e estado anunciados. |
| 25 | P1 / M | **C:** `ui/dialog.tsx` não implementa semântica de diálogo, contenção/restauração de foco ou Escape. Substituir usos pela primitiva acessível existente, evitando manter duas infraestruturas. | Foco não escapa para o fundo; título é anunciado; fechar devolve foco ao acionador. |
| 26 | P1 / M | **C:** botões/inputs base e controles legados têm alturas menores que os 44px pedidos; exemplos: cores `size-9` e fechar com ícone 20px + padding de 6px. Ampliar a área de toque. | Todos os controles relevantes atingem pelo menos 44×44px sem colisão entre alvos. |
| 27 | P2 / M | **C/D:** ainda existem `transition-all`, `duration-300`, brilho e sombras animadas nas telas antigas. Aplicar feedback de toque compartilhado e movimento de transform/opacity. | Cards e botões respondem imediatamente; efeitos de hover não são necessários para entender ações. |
| 28 | P1 / S | **C/V:** redução de movimento já cobre componentes novos, mas animações legadas precisam de revisão, incluindo pulse/ping. | Preferência de movimento reduzido elimina animações dispensáveis e preserva feedback de estado. |
| 29 | P2 / M | **C/V:** existem textos de 10/11px e cores acadêmicas diretamente sobre superfícies. Rever escala e medir contraste, inclusive desabilitados e erros. | Conteúdo essencial permanece legível com aumento de texto; informação não depende apenas de cor. |
| 30 | P2 / M | **C:** layout força `dark` e `colorScheme: dark`. Completar tema claro/sistema se mantida a diretriz original. | Tema claro e escuro cobrem formulários, cores acadêmicas, barra do navegador e estados de interação sem flashes. |
| 31 | P2 / S | **C:** CSS esconde scrollbars universalmente com `!important`. Restringir essa decisão aos trilhos onde faz sentido. | Rolagem de formulários e listas é descobrível no desktop; trilho de dias mantém indicação visual de continuidade. |
| 32 | P2 / M | **V:** validar teclado virtual, notch, safe areas, telas baixas e zoom. A emulação de largura não substitui esse teste. | Campo focado, botão salvar, FAB e navegação não ficam cobertos nem disputam espaço. |

## 5. PWA, desempenho e prevenção de regressões

| ID | Prioridade / esforço | Evidência e melhoria | Critério de aceite |
| --- | --- | --- | --- |
| 33 | P1 / L | **C:** `public/sw.js` pré-carrega algumas rotas e ícones, mas não os bundles Next e não grava respostas de scripts/styles em cache. `/tarefas` e `/semestres` não estão na lista. Projetar um shell offline coerente com os assets de cada build. | Após uma visita online, fechar e reabrir offline carrega as rotas previstas com JS/CSS; rotas indisponíveis têm fallback explícito. |
| 34 | P1 / M | **C:** o SW usa cache fixo `v1`, apaga qualquer cache de outro nome na origem e ativa com `skipWaiting/claim`. Versionar assets, limitar limpeza ao prefixo do app e definir atualização segura. | Atualização não mistura HTML e JS de builds diferentes nem apaga cache alheio; formulário aberto não se perde. |
| 35 | P2 / S | **C/V:** registro do SW depende de um listener de `load` dentro de script `afterInteractive`. Tornar registro robusto quando o evento já ocorreu e evitar interferência em desenvolvimento. | Registro funciona independentemente do momento de execução e falha tem diagnóstico verificável. |
| 36 | P1 / M | **D:** definir contrato offline: leitura do último dado conhecido, indicação de estado e resposta honesta às ações sem rede. Fila de escrita é uma evolução separada, não requisito automático. | Sem conexão não aparece sucesso falso; usuário sabe o que está salvo e consegue tentar novamente. |
| 37 | P2 / M | **V:** medir abertura fria, troca de dia, listas extensas, custo do blur e animações em aparelho modesto, usando build de produção. | Só aplicar memoização, virtualização ou redução de blur se a medição apontar gargalo; registrar antes/depois. |
| 38 | P1 / S | **C, executado:** `npm run lint` falhou: `next lint` foi interpretado como diretório inexistente `frontend/lint`. Corrigir comando/configuração e adicionar verificação do frontend à CI. | Lint executa de verdade; pipeline roda verificações adequadas e bloqueia regressão. |
| 39 | P1 / M | **D:** complementar testes atuais com falha de mutação, invalidação de cache, troca rápida de semestre e atualização/offline. Acrescentar teste de fluxo aos poucos. | Cobertura protege os comportamentos de maior risco, sem testes que apenas repetem detalhes de implementação. |
| 40 | P3 / M | **D:** atalhos de instalação, lembretes/notificações e exportação podem ser avaliados depois da base estável. Confirmar necessidade antes de criar infraestrutura. | Cada recurso resolve uma necessidade demonstrada; notificações têm configuração e consentimento explícitos. |

## Ordem recomendada de execução

1. **Confiabilidade:** 01–07 e 38–39. Primeiro impedir sucesso falso, dados visualmente antigos e erros tratados como lista vazia.
2. **Acesso e ações:** 22, 24–26 e 28. Reutilizar a gaveta existente, corrigir seleção e padronizar áreas de toque.
3. **PWA:** 33–36, junto da investigação do contrato de faltas em 08. Não anunciar funcionamento offline completo antes do teste de produção.
4. **Hoje e Tarefas:** 11–18. Organizar conteúdo antes de adicionar novos efeitos.
5. **Restante do produto:** 19–21, 27, 29–32. Migrar uma tela por vez com os mesmos componentes/tokens.
6. **Medições e casos de borda:** 09–10, 16, 23 e 37 durante as entregas relacionadas. Item 40 fica fora do escopo inicial.

## O que preservar

- App Shell, reserva de safe areas e navegação inferior flutuante.
- Seletor horizontal com datas locais e seleção centralizada.
- Bottom Sheet Base UI reutilizável e TaskCard compartilhado.
- Feedback de tarefa com pendência/erro e proteção contra acionamento concorrente.
- Proteção da agenda contra respostas atrasadas e rollback já introduzido na conclusão de tarefas.
- Stack e dependências existentes; não há achado nesta revisão que justifique uma reescrita total.

## Limites e validação final

O único comando de qualidade executado nesta rodada foi `npm run lint`, que falhou como descrito no item 38. Os achados marcados C vêm da leitura do código; não representam todos cenários reproduzidos em runtime. Não foram executadas mutações sobre dados do usuário nesta auditoria.

Antes de encerrar a reimaginação, validar em iOS Safari/standalone e Android Chrome/instalado: teclado, safe areas, voltar, leitura por tecnologia assistiva, rede lenta/offline, retorno do background e atualização entre builds. Usar também desktop e largura estreita, títulos longos, listas vazias e listas extensas. Cada entrega deve informar quais verificações realmente foram executadas.
